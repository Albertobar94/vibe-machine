use crate::asset_protocol::load_and_cache_track;
use crate::database::db_mark_liked;
use serde::{Deserialize, Serialize};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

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

/// Debouncer state for rapid decisions
struct DebouncerState {
    last_event: Option<TrackChangedEvent>,
    last_timestamp: Instant,
    pending_history_writes: Vec<(String, String)>, // (filepath, decision)
}

lazy_static::lazy_static! {
    static ref DEBOUNCER: Arc<Mutex<DebouncerState>> = Arc::new(Mutex::new(DebouncerState {
        last_event: None,
        last_timestamp: Instant::now(),
        pending_history_writes: Vec::new(),
    }));
}

/// Handle track changed event with debouncing
///
/// Debounces rapid decisions (100ms window) and only prefetches the final track,
/// but marks ALL intermediate tracks in history.
pub fn handle_track_changed(event: TrackChangedEvent, all_tracks: Vec<String>) {
    thread::spawn(move || {
        // Add to pending history writes
        {
            let mut debouncer = DEBOUNCER.lock().unwrap();
            debouncer.pending_history_writes.push((event.filepath.clone(), event.decision.clone()));
            debouncer.last_event = Some(event.clone());
            debouncer.last_timestamp = Instant::now();
        }

        // Wait for debounce window (100ms)
        thread::sleep(Duration::from_millis(100));

        // Check if we're the latest event
        let (final_event, history_writes) = {
            let mut debouncer = DEBOUNCER.lock().unwrap();
            let elapsed = debouncer.last_timestamp.elapsed();

            if elapsed < Duration::from_millis(100) {
                // Another event came in, we're not the final one
                return;
            }

            // We're the final event - take all pending history writes
            let history_writes = std::mem::take(&mut debouncer.pending_history_writes);
            let final_event = debouncer.last_event.take();

            (final_event, history_writes)
        };

        if let Some(event) = final_event {
            println!("[Decision] Track {} decided: {} -> now prefetching next {} tracks",
                event.index + 1, event.decision, PREFETCH_COUNT);

            // Write all pending history entries
            for (filepath, decision) in history_writes {
                if let Err(e) = db_mark_liked(filepath.clone(), decision.clone()) {
                    eprintln!("[History] ✗ Failed to mark liked: {}", e);
                }
            }

            // Prefetch next PREFETCH_COUNT tracks SEQUENTIALLY (no spawning per track)
            let start_index = event.index + 1;
            let end_index = (start_index + PREFETCH_COUNT).min(all_tracks.len());
            let prefetch_count = end_index - start_index;

            if prefetch_count > 0 {
                println!("[Prefetch] Starting prefetch of tracks {} to {}", start_index + 1, end_index);
                for i in start_index..end_index {
                    if let Some(filepath) = all_tracks.get(i) {
                        prefetch_track_sync(filepath, i - start_index, prefetch_count);
                    }
                }
                println!("[Prefetch] Complete");
            }
        }
    });
}

/// Prefetch next N tracks (current + 24 next = 25 total in cache)
const PREFETCH_COUNT: usize = 25;

/// Prefetch a track synchronously (called from already-spawned thread)
///
/// Loads metadata, artwork, audio bytes into cache.
/// load_and_cache_track handles duplicate detection and locking.
fn prefetch_track_sync(filepath: &str, index: usize, total: usize) {
    match load_and_cache_track(filepath) {
        Ok(cached_track) => {
            let audio_mb = cached_track.audio_data.as_ref()
                .map(|d| d.len() as f64 / 1_000_000.0)
                .unwrap_or(0.0);
            println!(
                "[Prefetch] ✓ {}/{}: {} ({:.2}MB)",
                index + 1,
                total,
                cached_track.metadata.title.as_deref().unwrap_or("Unknown"),
                audio_mb
            );
        }
        Err(e) => {
            // Skip "another thread" and "already cached" messages silently
            if !e.contains("another thread") && !e.contains("already cached") {
                eprintln!("[Prefetch] ✗ Failed {}: {}",
                    filepath.split('/').last().unwrap_or(filepath), e);
            }
        }
    }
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
pub fn prefetch_next_track(
    current_index: usize,
    all_tracks: Vec<String>,
) -> Result<(), String> {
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

    for i in start_index..end_index {
        if let Some(filepath) = all_tracks.get(i) {
            prefetch_track_async(filepath);
            prefetched += 1;
        }
    }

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
