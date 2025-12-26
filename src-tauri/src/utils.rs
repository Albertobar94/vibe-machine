use sha2::{Digest, Sha256};
use std::path::Path;

/// Get the hash for a file path (used as unique identifier)
/// Combines file path with file size for uniqueness
pub fn get_file_hash(filepath: &str) -> String {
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

/// Extract folder from path
pub fn get_folder_from_path(filepath: &str) -> String {
    Path::new(filepath)
        .parent()
        .and_then(|p| p.to_str())
        .unwrap_or("")
        .to_string()
}

/// Extract filename from path
pub fn get_filename_from_path(filepath: &str) -> String {
    Path::new(filepath)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_string()
}
