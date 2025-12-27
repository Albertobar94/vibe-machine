// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod asset_protocol;
mod audio;
mod cache;
mod database;
mod errors;
mod file_ops;
mod history;
mod prefetch;
mod smart_play;
mod telemetry;
mod utils;

use asset_protocol::{cache_track, get_track_id, get_track_metadata_cached, handle_asset_request};
use audio::{get_artwork, get_track_metadata};
use cache::{clear_cache, ensure_track_cached, get_cache_metrics, get_cache_size, is_track_cached};
use database::{
    db_clear_history, db_get_history, db_get_history_stats, db_is_liked, db_mark_liked,
    db_remove_from_history, db_seed_from_json, init_database,
};
use file_ops::{
    batch_move_files, batch_trash_files, move_file, move_to_trash, remove_artwork, scan_folder,
};
// Keep legacy history commands for backwards compatibility during migration
use history::{
    clear_history, get_history, get_history_stats, init_history, is_liked, mark_liked,
    remove_from_history,
};
use prefetch::{notify_track_changed, prefetch_next_track, prefetch_tracks};
use smart_play::{get_smart_play_timestamps, validate_smart_play_settings};
use tracing::{info, warn};

fn main() {
    // Initialize telemetry first (logging + Sentry)
    let _sentry_guard = telemetry::init();

    info!(target: "init", "VibeMachine starting...");

    // Initialize JSON history as fallback
    init_history();

    // On macOS, activate the app before building the Tauri app
    #[cfg(target_os = "macos")]
    {
        use cocoa::appkit::{NSApp, NSApplication, NSApplicationActivationPolicy};
        unsafe {
            let app = NSApp();
            app.setActivationPolicy_(
                NSApplicationActivationPolicy::NSApplicationActivationPolicyRegular,
            );
            app.activateIgnoringOtherApps_(true);
        }
    }

    // Initialize database in background thread (non-blocking)
    info!(target: "init", "Spawning database init thread...");
    std::thread::spawn(|| {
        let start = std::time::Instant::now();
        if let Err(e) = init_database() {
            warn!(target: "init", error = ?e, "Failed to initialize SQLite database, falling back to JSON");
        } else {
            info!(target: "init", duration_ms = start.elapsed().as_millis() as u64, "Database initialized");
        }
    });

    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            // File operations
            scan_folder,
            move_file,
            move_to_trash,
            batch_move_files,
            batch_trash_files,
            remove_artwork,
            // Audio metadata
            get_track_metadata,
            get_track_metadata_cached,
            get_artwork,
            // Cache management
            get_cache_metrics,
            get_cache_size,
            is_track_cached,
            clear_cache,
            cache_track,
            get_track_id,
            ensure_track_cached,
            // Prefetch
            prefetch_next_track,
            prefetch_tracks,
            notify_track_changed,
            // Smart Play
            get_smart_play_timestamps,
            validate_smart_play_settings,
            // SQLite history (new, preferred)
            db_mark_liked,
            db_is_liked,
            db_get_history,
            db_get_history_stats,
            db_clear_history,
            db_remove_from_history,
            db_seed_from_json,
            // Legacy JSON history (for backwards compatibility)
            mark_liked,
            is_liked,
            get_history,
            get_history_stats,
            clear_history,
            remove_from_history,
        ])
        .register_uri_scheme_protocol("asset", move |_app, request| {
            handle_asset_request(request)
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");

    info!(target: "init", "Tauri app exited");
}
