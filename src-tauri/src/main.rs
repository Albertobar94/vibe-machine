// Prevents additional console window on Windows in release
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod audio;
mod history;
mod file_ops;

use audio::{get_track_metadata, get_artwork};
use history::{mark_liked, is_liked, init_history, get_history, get_history_stats, clear_history, remove_from_history};
use file_ops::{scan_folder, move_file, move_to_trash, remove_artwork, batch_move_files, batch_trash_files};

fn main() {
    // Initialize history on startup
    init_history();

    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            scan_folder,
            get_track_metadata,
            get_artwork,
            move_file,
            move_to_trash,
            batch_move_files,
            batch_trash_files,
            mark_liked,
            is_liked,
            remove_artwork,
            get_history,
            get_history_stats,
            clear_history,
            remove_from_history,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
