use serde::{Deserialize, Serialize};
use sha2::{Sha256, Digest};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct HistoryEntry {
    pub path: String,
    pub filename: String,
    pub folder: String,
    pub action: String,
    pub timestamp: u64,
    pub file_exists: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct HistoryStats {
    pub total: usize,
    pub liked: usize,
    pub disliked: usize,
    pub skipped: usize,
    pub files_missing: usize,
}

lazy_static::lazy_static! {
    static ref HISTORY: Mutex<HashMap<String, HistoryEntry>> = Mutex::new(HashMap::new());
    static ref HISTORY_FILE: PathBuf = {
        let mut path = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
        path.push(".vibe_machine");
        fs::create_dir_all(&path).ok();
        path.push("liked_history.json");
        path
    };
}

fn get_file_hash(filepath: &str) -> String {
    let path = Path::new(filepath);
    if let Ok(metadata) = path.metadata() {
        let key = format!("{}:{}", filepath, metadata.len());
        let mut hasher = Sha256::new();
        hasher.update(key.as_bytes());
        format!("{:x}", hasher.finalize())
    } else {
        // If file doesn't exist, hash just the path
        let mut hasher = Sha256::new();
        hasher.update(filepath.as_bytes());
        format!("{:x}", hasher.finalize())
    }
}

fn get_folder_from_path(filepath: &str) -> String {
    Path::new(filepath)
        .parent()
        .and_then(|p| p.to_str())
        .unwrap_or("")
        .to_string()
}

fn get_filename_from_path(filepath: &str) -> String {
    Path::new(filepath)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_string()
}

pub fn init_history() {
    if HISTORY_FILE.exists() {
        if let Ok(contents) = fs::read_to_string(HISTORY_FILE.as_path()) {
            if let Ok(history) = serde_json::from_str::<HashMap<String, HistoryEntry>>(&contents) {
                if let Ok(mut hist) = HISTORY.lock() {
                    *hist = history;
                }
            }
        }
    }
}

fn save_history() {
    if let Ok(history) = HISTORY.lock() {
        if let Ok(json) = serde_json::to_string_pretty(&*history) {
            fs::write(HISTORY_FILE.as_path(), json).ok();
        }
    }
}

#[tauri::command]
pub fn mark_liked(path: String, action: String) -> Result<(), String> {
    let file_hash = get_file_hash(&path);
    if file_hash.is_empty() {
        return Err("Could not hash file".to_string());
    }

    let entry = HistoryEntry {
        path: path.clone(),
        filename: get_filename_from_path(&path),
        folder: get_folder_from_path(&path),
        action,
        timestamp: std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs(),
        file_exists: Path::new(&path).exists(),
    };

    if let Ok(mut history) = HISTORY.lock() {
        history.insert(file_hash, entry);
    }

    save_history();
    Ok(())
}

#[tauri::command]
pub fn is_liked(path: String) -> Result<bool, String> {
    let file_hash = get_file_hash(&path);
    if file_hash.is_empty() {
        return Ok(false);
    }

    if let Ok(history) = HISTORY.lock() {
        Ok(history.contains_key(&file_hash))
    } else {
        Ok(false)
    }
}

#[tauri::command]
pub fn get_history(folder: Option<String>) -> Result<Vec<HistoryEntry>, String> {
    if let Ok(history) = HISTORY.lock() {
        let mut entries: Vec<HistoryEntry> = history.values()
            .filter(|entry| {
                // Check if file still exists and update status
                let exists = Path::new(&entry.path).exists();
                
                // Filter by folder if specified
                if let Some(ref folder_path) = folder {
                    entry.folder.starts_with(folder_path)
                } else {
                    true
                }
            })
            .map(|entry| {
                let mut e = entry.clone();
                e.file_exists = Path::new(&entry.path).exists();
                e
            })
            .collect();
        
        // Sort by timestamp descending (newest first)
        entries.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));
        
        Ok(entries)
    } else {
        Err("Could not read history".to_string())
    }
}

#[tauri::command]
pub fn get_history_stats(folder: Option<String>) -> Result<HistoryStats, String> {
    if let Ok(history) = HISTORY.lock() {
        let filtered: Vec<&HistoryEntry> = history.values()
            .filter(|entry| {
                if let Some(ref folder_path) = folder {
                    entry.folder.starts_with(folder_path)
                } else {
                    true
                }
            })
            .collect();
        
        let liked = filtered.iter()
            .filter(|e| e.action.starts_with("like") || e.action.starts_with("keep"))
            .count();
        let disliked = filtered.iter()
            .filter(|e| e.action == "dislike")
            .count();
        let skipped = filtered.iter()
            .filter(|e| e.action == "skip")
            .count();
        let files_missing = filtered.iter()
            .filter(|e| !Path::new(&e.path).exists())
            .count();
        
        Ok(HistoryStats {
            total: filtered.len(),
            liked,
            disliked,
            skipped,
            files_missing,
        })
    } else {
        Err("Could not read history".to_string())
    }
}

#[tauri::command]
pub fn clear_history(folder: Option<String>) -> Result<usize, String> {
    if let Ok(mut history) = HISTORY.lock() {
        let initial_count = history.len();
        
        if let Some(folder_path) = folder {
            // Clear only history for specific folder
            history.retain(|_, entry| !entry.folder.starts_with(&folder_path));
        } else {
            // Clear all history
            history.clear();
        }
        
        let removed = initial_count - history.len();
        
        // Save after clearing
        if let Ok(json) = serde_json::to_string_pretty(&*history) {
            fs::write(HISTORY_FILE.as_path(), json).ok();
        }
        
        Ok(removed)
    } else {
        Err("Could not clear history".to_string())
    }
}

#[tauri::command]
pub fn remove_from_history(path: String) -> Result<bool, String> {
    let file_hash = get_file_hash(&path);
    
    if let Ok(mut history) = HISTORY.lock() {
        if history.remove(&file_hash).is_some() {
            // Save after removing
            if let Ok(json) = serde_json::to_string_pretty(&*history) {
                fs::write(HISTORY_FILE.as_path(), json).ok();
            }
            Ok(true)
        } else {
            Ok(false)
        }
    } else {
        Err("Could not remove from history".to_string())
    }
}

// Get list of already processed file paths (for filtering in scan)
pub fn get_processed_paths() -> Vec<String> {
    if let Ok(history) = HISTORY.lock() {
        history.values().map(|e| e.path.clone()).collect()
    } else {
        Vec::new()
    }
}
