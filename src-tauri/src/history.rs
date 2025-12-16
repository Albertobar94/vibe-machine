use serde::{Deserialize, Serialize};
use sha2::{Sha256, Digest};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

#[derive(Debug, Serialize, Deserialize, Clone)]
struct HistoryEntry {
    path: String,
    action: String,
    timestamp: u64,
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
        String::new()
    }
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
        action,
        timestamp: std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs(),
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


