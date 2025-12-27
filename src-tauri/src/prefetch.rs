use crate::asset_protocol::load_and_cache_track;
use crate::database::db_mark_liked;
use crate::telemetry::get_thread_id;
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::mpsc;
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};
use tracing::{debug, error, info};

/// Global prefetch counter for unique prefetch IDs
static PREFETCH_COUNTER: AtomicU32 = AtomicU32::new(0);

/// Number of tracks to prefetch per decision (batch)
const PREFETCH_BATCH_SIZE: usize = 5;

/// How far ahead to look when prefetching (N+26 means 26 tracks ahead)
const PREFETCH_LOOKAHEAD: usize = 26;

/// Prefetch request message
#[derive(Debug, Clone)]
struct PrefetchRequest {
    track_index: usize,
    filepath: String,
}

lazy_static::lazy_static! {
    /// Global prefetch channel (initialized once, shared sender)
    static ref PREFETCH_CHANNEL: (mpsc::Sender<PrefetchRequest>, Arc<Mutex<Option<mpsc::Receiver<PrefetchRequest>>>>) = {
        let (sender, receiver) = mpsc::channel();
        (sender, Arc::new(Mutex::new(Some(receiver))))
    };
}

/// Track changed event from frontend
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrackChangedEvent {
    pub index: usize,
    pub filepath: String,
    pub decision: String,
    pub timestamp: u64,
    pub total_tracks: Option<usize>,
}

/// Initialize dedicated prefetch thread (called once on first use)
fn init_prefetch_thread() {
    // Take receiver from the lazy_static, spawn thread, then put it back (thread owns the moved receiver)
    let receiver_arc = PREFETCH_CHANNEL.1.clone();
    let receiver_option = receiver_arc.lock().unwrap().take();

    if let Some(receiver) = receiver_option {
        thread::spawn(move || {
            let thread_id = get_thread_id();
            info!(target: "prefetch", thread_id = %thread_id, "Dedicated prefetch thread started");

            loop {
                match receiver.recv() {
                    Ok(request) => {
                        let track_number = request.track_index + 1;
                        let filename = request
                            .filepath
                            .split('/')
                            .last()
                            .unwrap_or(&request.filepath);

                        let start = Instant::now();
                        match load_and_cache_track(&request.filepath) {
                            Ok(_) => {
                                let duration_ms = start.elapsed().as_millis() as u64;
                                debug!(
                                    target: "prefetch",
                                    track_number,
                                    filename,
                                    duration_ms,
                                    "Track prefetched"
                                );
                            }
                            Err(e) => {
                                error!(
                                    target: "prefetch",
                                    track_number,
                                    filename,
                                    error = %e,
                                    "Failed to prefetch track"
                                );
                            }
                        }
                    }
                    Err(_) => {
                        // Channel closed, thread should exit
                        debug!(target: "prefetch", "Prefetch thread exiting (channel closed)");
                        break;
                    }
                }
            }
        });
    }
}

/// Get the prefetch channel sender (thread-safe, initializes thread on first call)
fn get_prefetch_sender() -> &'static mpsc::Sender<PrefetchRequest> {
    static INIT: std::sync::Once = std::sync::Once::new();
    INIT.call_once(|| {
        init_prefetch_thread();
    });
    &PREFETCH_CHANNEL.0
}

/// Handle track changed event with IMMEDIATE batch prefetch (NO DEBOUNCE)
///
/// On every decision, immediately prefetches a batch of tracks ahead.
/// History writes are still debounced (non-critical path).
pub fn handle_track_changed(event: TrackChangedEvent, all_tracks: Vec<String>) {
    let prefetch_id = PREFETCH_COUNTER.fetch_add(1, Ordering::SeqCst);

    info!(
        target: "decision",
        prefetch_id,
        track = event.index + 1,
        decision = %event.decision,
        total = event.total_tracks.unwrap_or(all_tracks.len()),
        "Track decided"
    );

    // IMMEDIATE batch prefetch - NO DEBOUNCE
    // User decided on track N, now moves to N+1
    // Prefetch tracks from (N + LOOKAHEAD) to (N + LOOKAHEAD + BATCH_SIZE)
    let batch_start = event.index + PREFETCH_LOOKAHEAD;
    let batch_end = (batch_start + PREFETCH_BATCH_SIZE).min(all_tracks.len());

    if batch_start < all_tracks.len() {
        let sender = get_prefetch_sender();
        let mut sent_count = 0;

        for i in batch_start..batch_end {
            if let Some(filepath) = all_tracks.get(i) {
                let prefetch_request = PrefetchRequest {
                    track_index: i,
                    filepath: filepath.clone(),
                };

                if let Err(e) = sender.send(prefetch_request) {
                    error!(
                        target: "prefetch",
                        track_index = i,
                        error = %e,
                        "Failed to send prefetch request"
                    );
                } else {
                    sent_count += 1;
                }
            }
        }

        if sent_count > 0 {
            debug!(
                target: "prefetch",
                prefetch_id,
                current_track = event.index + 1,
                batch_start = batch_start + 1,
                batch_end,
                sent = sent_count,
                "Batch prefetch requests sent"
            );
        }
    }

    // History write in background (debounced is fine for non-critical writes)
    let filepath = event.filepath.clone();
    let decision = event.decision.clone();
    thread::spawn(move || {
        // Small delay to batch rapid writes
        thread::sleep(Duration::from_millis(50));

        if let Err(e) = db_mark_liked(filepath, decision) {
            error!(target: "decision", prefetch_id, error = %e, "Failed history write");
        }
    });
}

/// Prefetch a track synchronously (called from already-spawned thread)
///
/// Loads metadata, artwork, audio bytes into cache.
/// load_and_cache_track handles duplicate detection and locking.
fn prefetch_track_sync(filepath: &str, _index: usize, _total: usize) {
    // Note: logging is now handled in load_and_cache_track and the caller
    let _ = load_and_cache_track(filepath);
}

/// Legacy async prefetch for Tauri commands (spawns thread)
fn prefetch_track_async(filepath: &str) {
    let filepath = filepath.to_string();
    thread::spawn(move || {
        prefetch_track_sync(&filepath, 0, 1);
    });
}

/// Tauri command to manually trigger prefetch
///
/// Useful for testing and manual cache warming.
#[tauri::command]
pub fn prefetch_next_track(current_index: usize, all_tracks: Vec<String>) -> Result<(), String> {
    let next_index = current_index + 1;
    if next_index < all_tracks.len() {
        prefetch_track_async(&all_tracks[next_index]);
        Ok(())
    } else {
        Err("No next track to prefetch".to_string())
    }
}

/// Tauri command to prefetch multiple tracks at once
///
/// Useful for initial cache warming when session starts.
#[tauri::command]
pub fn prefetch_tracks(
    start_index: usize,
    count: usize,
    all_tracks: Vec<String>,
) -> Result<usize, String> {
    let end_index = (start_index + count).min(all_tracks.len());
    let mut prefetched = 0;

    info!(
        target: "prefetch",
        start = start_index + 1,
        end = end_index,
        count,
        "Manual prefetch requested"
    );

    for i in start_index..end_index {
        if let Some(filepath) = all_tracks.get(i) {
            prefetch_track_async(filepath);
            prefetched += 1;
        }
    }

    debug!(target: "prefetch", spawned = prefetched, "Async prefetch threads spawned");
    Ok(prefetched)
}

/// Tauri command to handle track changed notification
///
/// Called from frontend when user makes a decision on a track.
/// Debounces rapid decisions and prefetches next track.
#[tauri::command]
pub fn notify_track_changed(
    index: usize,
    filepath: String,
    decision: String,
    total_tracks: usize,
    all_tracks: Vec<String>,
) -> Result<(), String> {
    let event = TrackChangedEvent {
        index,
        filepath,
        decision,
        timestamp: std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_millis() as u64,
        total_tracks: Some(total_tracks),
    };

    handle_track_changed(event, all_tracks);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_track_changed_event_serialization() {
        let event = TrackChangedEvent {
            index: 5,
            filepath: "/path/to/track.mp3".to_string(),
            decision: "liked".to_string(),
            timestamp: 1234567890,
            total_tracks: Some(100),
        };

        let json = serde_json::to_string(&event).unwrap();
        let deserialized: TrackChangedEvent = serde_json::from_str(&json).unwrap();

        assert_eq!(deserialized.index, 5);
        assert_eq!(deserialized.filepath, "/path/to/track.mp3");
        assert_eq!(deserialized.decision, "liked");
        assert_eq!(deserialized.total_tracks, Some(100));
    }

    #[test]
    fn test_prefetch_next_track_command() {
        let tracks = vec![
            "/track1.mp3".to_string(),
            "/track2.mp3".to_string(),
            "/track3.mp3".to_string(),
        ];

        // Should succeed for valid index
        let result = prefetch_next_track(0, tracks.clone());
        assert!(result.is_ok());

        // Should fail for last track
        let result = prefetch_next_track(2, tracks);
        assert!(result.is_err());
    }

    #[test]
    fn test_prefetch_tracks_command() {
        let tracks = vec![
            "/track1.mp3".to_string(),
            "/track2.mp3".to_string(),
            "/track3.mp3".to_string(),
            "/track4.mp3".to_string(),
            "/track5.mp3".to_string(),
        ];

        // Prefetch 3 tracks starting from index 1
        let result = prefetch_tracks(1, 3, tracks.clone());
        assert!(result.is_ok());
        assert_eq!(result.unwrap(), 3); // Should prefetch tracks 1, 2, 3

        // Prefetch beyond end of list
        let result = prefetch_tracks(3, 10, tracks);
        assert!(result.is_ok());
        assert_eq!(result.unwrap(), 2); // Should only prefetch tracks 3, 4 (max 5 total)
    }
}
