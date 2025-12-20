// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod audio;
mod database;
mod errors;
mod file_ops;
mod history;

use audio::{get_artwork, get_track_metadata};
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

fn main() {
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
    std::thread::spawn(|| {
        if let Err(e) = init_database() {
            eprintln!("Warning: Failed to initialize SQLite database: {:?}", e);
            eprintln!("Falling back to JSON history storage");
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
            get_artwork,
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
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
