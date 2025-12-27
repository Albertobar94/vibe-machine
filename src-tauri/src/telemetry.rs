//! Telemetry and logging configuration
//!
//! This module sets up:
//! - Structured logging with tracing
//! - Sentry integration for production error tracking
//! - Debug mode for verbose local logging
//! - Performance monitoring with thread tracking and memory usage

use sentry::ClientInitGuard;
use std::env;
use std::fs::OpenOptions;
use std::io::Write;
use std::sync::Mutex;
use std::thread;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};

/// Check if debug mode is enabled via environment variable
pub fn is_debug_mode() -> bool {
    env::var("VIBE_DEBUG").map(|v| v == "1" || v == "true").unwrap_or(false)
        || cfg!(debug_assertions)
}

/// Initialize the telemetry system
///
/// Returns a Sentry guard that must be kept alive for the duration of the app.
/// When the guard is dropped, Sentry will flush any pending events.
pub fn init() -> Option<ClientInitGuard> {
    // Set up tracing subscriber with environment filter
    let filter = if is_debug_mode() {
        // In debug mode, show all logs from our crate
        EnvFilter::new("vibe_machine=debug,info")
    } else {
        // In release mode, only show warnings and errors
        EnvFilter::new("vibe_machine=info,warn")
    };

    // Create the base subscriber
    let subscriber = tracing_subscriber::registry().with(filter);

    // Add console formatting layer
    let fmt_layer = tracing_subscriber::fmt::layer()
        .with_target(true)
        .with_thread_ids(false)
        .with_file(false)
        .with_line_number(false);

    // Initialize Sentry if DSN is provided
    let sentry_dsn = env::var("RUST_SENTRY_DSN")
        .or_else(|_| env::var("SENTRY_DSN"))
        .ok();

    let sentry_guard = sentry_dsn.map(|dsn| {
        let guard = sentry::init((
            dsn,
            sentry::ClientOptions {
                release: sentry::release_name!(),
                environment: Some(
                    if cfg!(debug_assertions) {
                        "development"
                    } else {
                        "production"
                    }
                    .into(),
                ),
                // Sample all transactions in production
                traces_sample_rate: 1.0,
                // Attach stack traces to all events
                attach_stacktrace: true,
                // Enable auto session tracking
                auto_session_tracking: true,
                ..Default::default()
            },
        ));

        guard
    });

    // Add Sentry layer if initialized
    if sentry_guard.is_some() {
        let sentry_layer = sentry_tracing::layer();
        subscriber.with(fmt_layer).with(sentry_layer).init();
        // Note: Can't use tracing here since subscriber isn't initialized yet
        eprintln!("[telemetry] Sentry + tracing initialized (debug_mode: {})", is_debug_mode());
    } else {
        subscriber.with(fmt_layer).init();
        eprintln!("[telemetry] Tracing initialized without Sentry (debug_mode: {})", is_debug_mode());
    }

    sentry_guard
}

/// Get current thread ID as a string
/// Uses Debug formatting which is stable
pub fn get_thread_id() -> String {
    format!("{:?}", thread::current().id())
}

/// Get memory usage in bytes (resident set size)
/// Returns None if unavailable on this platform
pub fn get_memory_usage() -> Option<usize> {
    #[cfg(target_os = "linux")]
    {
        // Read from /proc/self/status on Linux
        std::fs::read_to_string("/proc/self/status")
            .ok()
            .and_then(|content| {
                content
                    .lines()
                    .find(|line| line.starts_with("VmRSS:"))
                    .and_then(|line| {
                        line.split_whitespace()
                            .nth(1)
                            .and_then(|val| val.parse::<usize>().ok())
                            .map(|kb| kb * 1024)
                    })
            })
    }
    #[cfg(not(target_os = "linux"))]
    {
        // For macOS and Windows, memory monitoring requires additional dependencies
        // For now, return None - can be extended later with proper crates
        None
    }
}

/// Log path for debug telemetry (NDJSON format)
/// Uses absolute path to ensure logs are written correctly
fn get_debug_log_path() -> String {
    // Try to use workspace root, fallback to relative path
    if let Ok(current_dir) = std::env::current_dir() {
        let path = current_dir.join(".cursor/debug.log");
        path.to_string_lossy().to_string()
    } else {
        ".cursor/debug.log".to_string()
    }
}

lazy_static::lazy_static! {
    /// Mutex-protected file handle for debug logging
    static ref DEBUG_LOG_FILE: Mutex<Option<std::fs::File>> = Mutex::new(None);
}

/// Initialize debug log file (called once)
fn init_debug_log_file() {
    let mut file_guard = DEBUG_LOG_FILE.lock().unwrap();
    if file_guard.is_none() {
        let log_path = get_debug_log_path();
        // Ensure .cursor directory exists
        if let Some(parent) = std::path::Path::new(&log_path).parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        if let Ok(file) = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&log_path)
        {
            *file_guard = Some(file);
        }
    }
}

/// Write a telemetry log entry in NDJSON format
pub fn write_debug_log(entry: serde_json::Value) {
    init_debug_log_file();
    let mut file_guard = DEBUG_LOG_FILE.lock().unwrap();
    if let Some(ref mut file) = *file_guard {
        if let Ok(json) = serde_json::to_string(&entry) {
            let _ = writeln!(file, "{}", json);
            let _ = file.flush();
        }
    }
}

/// Log a performance span to Sentry
#[macro_export]
macro_rules! perf_span {
    ($name:expr, $($body:tt)*) => {{
        let _span = tracing::info_span!($name).entered();
        let start = std::time::Instant::now();
        let result = { $($body)* };
        let duration = start.elapsed();
        tracing::info!(
            target: "perf",
            duration_ms = duration.as_millis() as u64,
            "{}",
            $name
        );
        result
    }};
}

/// Helper to create a timed operation span with thread and memory tracking
pub struct TimedSpan {
    name: String,
    start: std::time::Instant,
    thread_id: String,
    memory_before: Option<usize>,
    finished: bool,
}

impl TimedSpan {
    pub fn new(name: &str) -> Self {
        Self {
            name: name.to_string(),
            start: std::time::Instant::now(),
            thread_id: get_thread_id(),
            memory_before: get_memory_usage(),
            finished: false,
        }
    }


    /// Log completion with full telemetry data
    pub fn finish(mut self, additional_data: Option<serde_json::Value>) {
        self.finished = true;
        self.log_completion(additional_data);
    }

    fn log_completion(&self, additional_data: Option<serde_json::Value>) {
        let duration = self.start.elapsed();
        let duration_ms = duration.as_millis() as u64;
        let memory_after = get_memory_usage();
        let memory_delta = memory_after
            .and_then(|after| self.memory_before.map(|before| after.saturating_sub(before)));

        // Log to tracing
        tracing::debug!(
            target: "perf",
            operation = %self.name,
            duration_ms,
            thread_id = %self.thread_id,
            memory_before_mb = self.memory_before.map(|b| b as f64 / 1_000_000.0),
            memory_after_mb = memory_after.map(|a| a as f64 / 1_000_000.0),
            memory_delta_mb = memory_delta.map(|d| d as f64 / 1_000_000.0),
            exceeds_16ms = duration_ms > 16,
            "Operation complete"
        );

        // Log to debug log file (NDJSON format)
        let mut log_entry = serde_json::json!({
            "timestamp": std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_millis(),
            "location": format!("telemetry.rs:TimedSpan"),
            "message": "Performance operation",
            "data": {
                "operation": self.name,
                "duration_ms": duration_ms,
                "thread_id": self.thread_id,
                "exceeds_16ms": duration_ms > 16,
                "memory_before_bytes": self.memory_before,
                "memory_after_bytes": memory_after,
                "memory_delta_bytes": memory_delta,
            },
            "sessionId": "telemetry",
        });

        if let Some(additional) = additional_data {
            if let Some(data) = log_entry.get_mut("data").and_then(|d| d.as_object_mut()) {
                if let Some(additional_obj) = additional.as_object() {
                    for (k, v) in additional_obj {
                        data.insert(k.clone(), v.clone());
                    }
                }
            }
        }

        write_debug_log(log_entry);
    }
}

impl Drop for TimedSpan {
    fn drop(&mut self) {
        // Log on drop if not explicitly finished (backward compatibility)
        if !self.finished {
            self.log_completion(None);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_debug_mode_detection() {
        // In test mode, debug_assertions is true
        assert!(is_debug_mode());
    }

    #[test]
    fn test_timed_span() {
        let span = TimedSpan::new("test_operation");
        std::thread::sleep(std::time::Duration::from_millis(10));
        assert!(span.elapsed_ms() >= 10);
    }
}
