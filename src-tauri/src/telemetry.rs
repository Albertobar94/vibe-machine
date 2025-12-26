//! Telemetry and logging configuration
//!
//! This module sets up:
//! - Structured logging with tracing
//! - Sentry integration for production error tracking
//! - Debug mode for verbose local logging

use sentry::ClientInitGuard;
use std::env;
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

/// Helper to create a timed operation span
pub struct TimedSpan {
    name: String,
    start: std::time::Instant,
}

impl TimedSpan {
    pub fn new(name: &str) -> Self {
        Self {
            name: name.to_string(),
            start: std::time::Instant::now(),
        }
    }

    pub fn elapsed_ms(&self) -> u64 {
        self.start.elapsed().as_millis() as u64
    }
}

impl Drop for TimedSpan {
    fn drop(&mut self) {
        let duration = self.start.elapsed();
        tracing::debug!(
            target: "perf",
            operation = %self.name,
            duration_ms = duration.as_millis() as u64,
            "Operation complete"
        );
    }
}

/// Capture an error and send to Sentry
pub fn capture_error(error: &str) {
    tracing::error!("{}", error);
    sentry::capture_message(error, sentry::Level::Error);
}

/// Capture a warning and send to Sentry
pub fn capture_warning(warning: &str) {
    tracing::warn!("{}", warning);
    sentry::capture_message(warning, sentry::Level::Warning);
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
