use crate::asset_protocol::load_and_cache_track;
use crate::cache::TrackCache;
use crate::database;
use crate::errors::{AppError, ScanPhase, ScanProgress};
use crate::telemetry::TimedSpan;
use audiotags::Tag;
use rand::seq::SliceRandom;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use std::sync::atomic::{AtomicU32, Ordering};
use std::thread;
use std::time::Instant;
use tauri::Window;
use trash;
use tracing::{debug, error, info, instrument, warn};
use walkdir::WalkDir;

/// Global scan counter for unique scan IDs
static SCAN_COUNTER: AtomicU32 = AtomicU32::new(0);

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
    pub tracks: Vec<String>,
    pub track_ids: Vec<String>,
    pub ignored: usize,
    pub already_liked: usize,
}

const AUDIO_EXTENSIONS: &[&str] = &["mp3", "wav", "m4a", "flac", "aiff", "aif"];
const PROGRESS_BATCH_SIZE: usize = 50; // Emit progress every N files scanned

fn should_ignore_file(path: &Path) -> bool {
    if let Some(filename) = path.file_name().and_then(|s| s.to_str()) {
        if filename.starts_with('.') || filename.starts_with('_') {
            return true;
        }
    }
    false
}

/// Scan folder with progress streaming via Tauri events
#[tauri::command]
#[instrument(skip(window), fields(path = %path, shuffle = %shuffle))]
pub async fn scan_folder(
    window: Window,
    path: String,
    shuffle: bool,
) -> Result<ScanResult, String> {
    // #region agent log
    let perf_span = TimedSpan::new("scan_folder");
    // #endregion
    
    let scan_id = SCAN_COUNTER.fetch_add(1, Ordering::SeqCst);
    let scan_start = Instant::now();

    info!(target: "scan", scan_id, path = %path, shuffle, "Scan started");

    let root = Path::new(&path);

    if !root.exists() {
        error!(target: "scan", scan_id, "Folder not found");
        // #region agent log
        perf_span.finish(Some(serde_json::json!({"scan_id": scan_id, "error": "folder_not_found", "path": path})));
        // #endregion
        return Err(AppError::FolderNotFound { path: path.clone() }.into());
    }

    // Emit starting phase
    debug!(target: "scan", scan_id, phase = "Starting", elapsed_ms = scan_start.elapsed().as_millis() as u64);
    let _ = window.emit(
        "scan_progress",
        ScanProgress {
            found: 0,
            scanned: 0,
            current_path: Some(path.clone()),
            phase: ScanPhase::Starting,
        },
    );

    // Get already processed paths from SQLite database
    // Uses try_lock() to avoid blocking if database is still initializing in background thread
    let db_start = Instant::now();
    let processed_paths = database::get_processed_paths();
    debug!(target: "scan", scan_id, processed_count = processed_paths.len(), duration_ms = db_start.elapsed().as_millis() as u64, "Loaded processed paths from DB");

    let mut tracks = Vec::new();
    let mut ignored = 0;
    let mut already_liked = 0;
    let mut scanned = 0;

    // Emit scanning phase
    debug!(target: "scan", scan_id, phase = "Scanning", elapsed_ms = scan_start.elapsed().as_millis() as u64);
    let _ = window.emit(
        "scan_progress",
        ScanProgress {
            found: 0,
            scanned: 0,
            current_path: None,
            phase: ScanPhase::Scanning,
        },
    );

    for entry in WalkDir::new(root)
        .follow_links(false)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        let entry_path = entry.path();
        scanned += 1;

        // Emit progress every PROGRESS_BATCH_SIZE files
        if scanned % PROGRESS_BATCH_SIZE == 0 {
            debug!(target: "scan", scan_id, scanned, found = tracks.len(), elapsed_ms = scan_start.elapsed().as_millis() as u64, "Scan progress");
            let _ = window.emit(
                "scan_progress",
                ScanProgress {
                    found: tracks.len(),
                    scanned,
                    current_path: entry_path.to_str().map(String::from),
                    phase: ScanPhase::Scanning,
                },
            );
        }

        // Skip _trash folder and .vibe_machine_trash
        if entry_path.components().any(|c| {
            let s = c.as_os_str().to_string_lossy();
            s == "_trash" || s == ".vibe_machine_trash"
        }) {
            ignored += 1;
            continue;
        }

        // Skip ignored files
        if should_ignore_file(entry_path) {
            ignored += 1;
            continue;
        }

        // Check if it's an audio file
        if let Some(ext) = entry_path.extension() {
            if let Some(ext_str) = ext.to_str() {
                if AUDIO_EXTENSIONS.contains(&ext_str.to_lowercase().as_str()) {
                    if let Some(path_str) = entry_path.to_str() {
                        // Check if already processed - O(1) HashSet lookup
                        if processed_paths.contains(path_str) {
                            already_liked += 1;
                            continue;
                        }
                        tracks.push(path_str.to_string());
                    }
                }
            }
        }
    }

    // Emit filtering phase
    debug!(target: "scan", scan_id, phase = "Filtering", elapsed_ms = scan_start.elapsed().as_millis() as u64);
    let _ = window.emit(
        "scan_progress",
        ScanProgress {
            found: tracks.len(),
            scanned,
            current_path: None,
            phase: ScanPhase::Filtering,
        },
    );

    // Sort or shuffle
    if shuffle {
        debug!(target: "scan", scan_id, phase = "Shuffling", elapsed_ms = scan_start.elapsed().as_millis() as u64);
        let _ = window.emit(
            "scan_progress",
            ScanProgress {
                found: tracks.len(),
                scanned,
                current_path: None,
                phase: ScanPhase::Shuffling,
            },
        );

        let mut rng = rand::thread_rng();
        tracks.shuffle(&mut rng);
    } else {
        debug!(target: "scan", scan_id, phase = "Sorting", elapsed_ms = scan_start.elapsed().as_millis() as u64);
        tracks.sort();
    }

    // Emit complete phase
    debug!(target: "scan", scan_id, phase = "Complete", elapsed_ms = scan_start.elapsed().as_millis() as u64);
    let _ = window.emit(
        "scan_progress",
        ScanProgress {
            found: tracks.len(),
            scanned,
            current_path: None,
            phase: ScanPhase::Complete,
        },
    );

    // Generate track IDs for all tracks
    let track_ids: Vec<String> = tracks
        .iter()
        .map(|filepath| TrackCache::generate_track_id(filepath))
        .collect();

    // Cache first track SYNCHRONOUSLY to ensure it's ready before UI renders
    // This guarantees first track is always a cache HIT
    if let Some(first_track) = tracks.first() {
        let first_start = Instant::now();
        let filename = first_track.split('/').last().unwrap_or(first_track);
        debug!(target: "scan", scan_id, filename, "Caching first track synchronously");

        match load_and_cache_track(first_track) {
            Ok(cached_track) => {
                let audio_mb = cached_track
                    .audio_data
                    .as_ref()
                    .map(|d| d.len() as f64 / 1_000_000.0)
                    .unwrap_or(0.0);
                info!(target: "scan", scan_id, filename, audio_mb, duration_ms = first_start.elapsed().as_millis() as u64, "First track cached");
            }
            Err(e) => {
                warn!(target: "scan", scan_id, filename, error = %e, "Failed to cache first track");
            }
        }
    }

    // Auto-cache remaining tracks (2-50) in background thread
    // Increased from 24 to 49 to provide larger buffer for rapid navigation
    let tracks_to_cache: Vec<String> = tracks.iter().skip(1).take(49).cloned().collect();
    let cache_count = tracks_to_cache.len();

    if cache_count > 0 {
        debug!(target: "scan", scan_id, cache_count, "Spawning auto-cache thread");

        let scan_id_for_thread = scan_id;
        thread::spawn(move || {
            // #region agent log
            let thread_span = TimedSpan::new("auto_cache_thread");
            let thread_id = crate::telemetry::get_thread_id();
            // #endregion
            
            let cache_start = Instant::now();
            info!(target: "autocache", scan_id = scan_id_for_thread, thread_id = %thread_id, count = cache_count, "Starting auto-cache");

            for (i, filepath) in tracks_to_cache.iter().enumerate() {
                let track_start = Instant::now();
                let filename = filepath.split('/').last().unwrap_or(filepath);

                match load_and_cache_track(filepath) {
                    Ok(cached_track) => {
                        let audio_mb = cached_track
                            .audio_data
                            .as_ref()
                            .map(|d| d.len() as f64 / 1_000_000.0)
                            .unwrap_or(0.0);
                        debug!(
                            target: "autocache",
                            scan_id = scan_id_for_thread,
                            index = i + 1,
                            total = cache_count,
                            filename,
                            audio_mb,
                            duration_ms = track_start.elapsed().as_millis() as u64,
                            "Track cached"
                        );
                    }
                    Err(e) => {
                        // Skip "another thread loading" and "already cached" errors silently
                        if !e.contains("another thread") && !e.contains("already cached") {
                            error!(
                                target: "autocache",
                                scan_id = scan_id_for_thread,
                                index = i + 1,
                                total = cache_count,
                                filename,
                                error = %e,
                                "Failed to cache track"
                            );
                        } else {
                            debug!(
                                target: "autocache",
                                scan_id = scan_id_for_thread,
                                index = i + 1,
                                total = cache_count,
                                filename,
                                reason = if e.contains("already cached") { "already cached" } else { "loading elsewhere" },
                                "Skipped caching"
                            );
                        }
                    }
                }
            }
            info!(
                target: "autocache",
                scan_id = scan_id_for_thread,
                thread_id = %thread_id,
                count = cache_count,
                duration_ms = cache_start.elapsed().as_millis() as u64,
                "Auto-cache complete"
            );
            
            // #region agent log
            thread_span.finish(Some(serde_json::json!({
                "scan_id": scan_id_for_thread,
                "thread_id": thread_id,
                "cache_count": cache_count,
            })));
            // #endregion
        });
    }

    info!(
        target: "scan",
        scan_id,
        tracks = tracks.len(),
        ignored,
        already_processed = already_liked,
        duration_ms = scan_start.elapsed().as_millis() as u64,
        "Scan complete"
    );

    // #region agent log
    perf_span.finish(Some(serde_json::json!({
        "scan_id": scan_id,
        "tracks_found": tracks.len(),
        "ignored": ignored,
        "already_processed": already_liked,
    })));
    // #endregion

    Ok(ScanResult {
        tracks,
        track_ids,
        ignored,
        already_liked,
    })
}

#[tauri::command]
#[instrument(skip_all, fields(source = %source_path, dest = %destination_path))]
pub fn move_file(
    source_path: String,
    destination_path: String,
    remove_artwork: bool,
) -> Result<bool, String> {
    let source = Path::new(&source_path);
    let dest_dir = Path::new(&destination_path);

    if !source.exists() {
        return Err(AppError::FileNotFound {
            path: source_path.clone(),
        }
        .into());
    }

    // Create destination directory if needed
    fs::create_dir_all(dest_dir).map_err(|e| AppError::CreateDirFailed {
        path: destination_path.clone(),
        reason: e.to_string(),
    })?;

    // Get filename and create destination path
    let filename = source.file_name().ok_or_else(|| AppError::PathInvalid {
        path: source_path.clone(),
        reason: "Invalid filename".to_string(),
    })?;

    let mut dest_path = dest_dir.join(filename);

    // Handle filename conflicts
    let mut counter = 1;
    while dest_path.exists() {
        if let Some(stem) = source.file_stem() {
            if let Some(ext) = source.extension() {
                let new_name = format!(
                    "{}_{}.{}",
                    stem.to_string_lossy(),
                    counter,
                    ext.to_string_lossy()
                );
                dest_path = dest_dir.join(new_name);
                counter += 1;
            }
        }
    }

    // Move the file
    fs::rename(&source, &dest_path).map_err(|e| AppError::MoveFailed {
        source: source_path.clone(),
        dest: dest_path.to_string_lossy().to_string(),
        reason: e.to_string(),
    })?;

    // Remove artwork if requested
    if remove_artwork {
        remove_artwork_from_file(&dest_path)?;
    }

    Ok(true)
}

#[tauri::command]
#[instrument(skip_all, fields(path = %source_path))]
pub fn move_to_trash(source_path: String, _trash_path: String) -> Result<bool, String> {
    let source = Path::new(&source_path);

    if !source.exists() {
        return Err(AppError::FileNotFound {
            path: source_path.clone(),
        }
        .into());
    }

    // Move to system trash using the trash crate
    trash::delete(source).map_err(|e| AppError::TrashFailed {
        path: source_path.clone(),
        reason: e.to_string(),
    })?;

    Ok(true)
}

// Batch operation for moving multiple files
#[tauri::command]
pub async fn batch_move_files(
    operations: Vec<(String, String, bool)>, // (source, dest, remove_artwork)
) -> Result<Vec<Result<bool, String>>, String> {
    let mut results = Vec::new();

    for (source, dest, remove_art) in operations {
        let result = move_file(source, dest, remove_art);
        results.push(result);
    }

    Ok(results)
}

// Batch operation for trashing multiple files
#[tauri::command]
pub async fn batch_trash_files(
    file_paths: Vec<String>,
) -> Result<Vec<Result<bool, String>>, String> {
    let mut results = Vec::new();

    for path in file_paths {
        let result = move_to_trash(path, String::new());
        results.push(result);
    }

    Ok(results)
}

#[tauri::command]
pub fn remove_artwork(path: String) -> Result<bool, String> {
    let file_path = Path::new(&path);
    remove_artwork_from_file(file_path)
}

fn remove_artwork_from_file(path: &Path) -> Result<bool, String> {
    let path_str = path.to_str().unwrap_or("unknown");

    if !path.exists() {
        return Err(AppError::FileNotFound {
            path: path_str.to_string(),
        }
        .into());
    }

    // Read the tag
    let mut tag = Tag::new()
        .read_from_path(path)
        .map_err(|e| AppError::AudioReadFailed {
            path: path_str.to_string(),
            reason: e.to_string(),
        })?;

    // Remove artwork
    tag.remove_album_cover();

    // Save the tag
    tag.write_to_path(path_str)
        .map_err(|e| AppError::ArtworkRemoveFailed {
            path: path_str.to_string(),
            reason: e.to_string(),
        })?;

    Ok(true)
}
