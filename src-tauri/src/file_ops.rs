use audiotags::Tag;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use walkdir::WalkDir;
use rand::seq::SliceRandom;
use crate::history;
use trash;

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
    pub tracks: Vec<String>,
    pub ignored: usize,
    pub already_liked: usize,
}

const AUDIO_EXTENSIONS: &[&str] = &["mp3", "wav", "m4a", "flac", "aiff", "aif"];

fn should_ignore_file(path: &Path) -> bool {
    if let Some(filename) = path.file_name().and_then(|s| s.to_str()) {
        if filename.starts_with('.') || filename.starts_with('_') {
            return true;
        }
    }
    false
}

#[tauri::command]
pub fn scan_folder(path: String, shuffle: bool) -> Result<ScanResult, String> {
    let root = Path::new(&path);
    
    if !root.exists() {
        return Err("Folder does not exist".to_string());
    }

    // Get already processed paths
    let processed_paths = history::get_processed_paths();
    
    let mut tracks = Vec::new();
    let mut ignored = 0;
    let mut already_liked = 0;

    for entry in WalkDir::new(root)
        .follow_links(false)
        .into_iter()
        .filter_map(|e| e.ok())
    {
        let path = entry.path();
        
        // Skip _trash folder and .vibe_machine_trash
        if path.components().any(|c| {
            let s = c.as_os_str().to_string_lossy();
            s == "_trash" || s == ".vibe_machine_trash"
        }) {
            ignored += 1;
            continue;
        }

        // Skip ignored files
        if should_ignore_file(path) {
            ignored += 1;
            continue;
        }

        // Check if it's an audio file
        if let Some(ext) = path.extension() {
            if let Some(ext_str) = ext.to_str() {
                if AUDIO_EXTENSIONS.contains(&ext_str.to_lowercase().as_str()) {
                    if let Some(path_str) = path.to_str() {
                        // Check if already processed
                        if processed_paths.contains(&path_str.to_string()) {
                            already_liked += 1;
                            continue;
                        }
                        tracks.push(path_str.to_string());
                    }
                }
            }
        }
    }

    // Sort or shuffle
    if shuffle {
        let mut rng = rand::thread_rng();
        tracks.shuffle(&mut rng);
    } else {
        tracks.sort();
    }

    Ok(ScanResult {
        tracks,
        ignored,
        already_liked,
    })
}

#[tauri::command]
pub fn move_file(
    source_path: String,
    destination_path: String,
    remove_artwork: bool,
) -> Result<bool, String> {
    let source = Path::new(&source_path);
    let dest_dir = Path::new(&destination_path);

    if !source.exists() {
        return Err("Source file does not exist".to_string());
    }

    // Create destination directory if needed
    fs::create_dir_all(dest_dir)
        .map_err(|e| format!("Failed to create destination directory: {}", e))?;

    // Get filename and create destination path
    let filename = source
        .file_name()
        .ok_or("Invalid filename")?;
    
    let mut dest_path = dest_dir.join(filename);

    // Handle filename conflicts
    let mut counter = 1;
    while dest_path.exists() {
        if let Some(stem) = source.file_stem() {
            if let Some(ext) = source.extension() {
                let new_name = format!("{}_{}.{}", 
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
    fs::rename(&source, &dest_path)
        .map_err(|e| format!("Failed to move file: {}", e))?;

    // Remove artwork if requested
    if remove_artwork {
        remove_artwork_from_file(&dest_path)?;
    }

    Ok(true)
}

#[tauri::command]
pub fn move_to_trash(source_path: String, _trash_path: String) -> Result<bool, String> {
    let source = Path::new(&source_path);

    if !source.exists() {
        return Err("Source file does not exist".to_string());
    }

    // Move to system trash using the trash crate
    trash::delete(source)
        .map_err(|e| format!("Failed to move file to system trash: {}", e))?;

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
    if !path.exists() {
        return Err("File does not exist".to_string());
    }

    // Read the tag
    let mut tag = Tag::new()
        .read_from_path(path)
        .map_err(|e| format!("Failed to read audio tags: {}", e))?;

    // Remove artwork
    tag.remove_album_cover();

    // Save the tag (audiotags expects &str, not &Path)
    tag.write_to_path(path.to_str().ok_or("Invalid path")?)
        .map_err(|e| format!("Failed to write tags: {}", e))?;

    Ok(true)
}
