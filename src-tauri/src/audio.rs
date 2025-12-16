use audiotags::Tag;
use base64::{Engine as _, engine::general_purpose};
use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct TrackMetadata {
    pub filepath: String,
    pub artist: Option<String>,
    pub title: Option<String>,
    pub album: Option<String>,
    pub genre: Option<String>,
    pub key: Option<String>,
    pub bpm: Option<String>,
    pub duration: f64,
    pub file_size: u64,
    pub file_type: String,
    pub has_artwork: bool,
}

#[tauri::command]
pub fn get_track_metadata(path: String) -> Result<TrackMetadata, String> {
    let file_path = Path::new(&path);
    
    if !file_path.exists() {
        return Err("File does not exist".to_string());
    }

    let metadata = std::fs::metadata(&file_path)
        .map_err(|e| format!("Failed to read file metadata: {}", e))?;
    
    let file_size = metadata.len();
    let file_type = file_path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("unknown")
        .to_uppercase();

    // Try to read audio tags
    let mut track = TrackMetadata {
        filepath: path.clone(),
        artist: None,
        title: None,
        album: None,
        genre: None,
        key: None,
        bpm: None,
        duration: 0.0,
        file_size,
        file_type,
        has_artwork: false,
    };

    if let Ok(tag) = Tag::new().read_from_path(&file_path) {
        track.artist = tag.artist().map(|s| s.to_string());
        track.title = tag.title().map(|s| s.to_string());
        track.album = tag.album_title().map(|s| s.to_string());
        track.genre = tag.genre().map(|s| s.to_string());
        track.duration = tag.duration().unwrap_or(0.0);
        
        // Check for artwork
        track.has_artwork = tag.album_cover().is_some();

        // Try to get BPM (not all formats support this through audiotags)
        // For now, we'll leave it as None - could be extended with format-specific parsing
    }

    // If no title, use filename
    if track.title.is_none() {
        track.title = file_path
            .file_stem()
            .and_then(|s| s.to_str())
            .map(|s| s.to_string());
    }

    Ok(track)
}

#[tauri::command]
pub fn get_artwork(path: String) -> Result<Option<String>, String> {
    let file_path = Path::new(&path);
    
    if !file_path.exists() {
        return Err("File does not exist".to_string());
    }

    if let Ok(tag) = Tag::new().read_from_path(&file_path) {
        if let Some(artwork) = tag.album_cover() {
            let encoded = general_purpose::STANDARD.encode(artwork.data);
            return Ok(Some(encoded));
        }
    }

    Ok(None)
}

