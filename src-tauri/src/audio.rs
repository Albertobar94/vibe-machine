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
    pub year: Option<i32>,
    pub bitrate: Option<u32>,
    pub sample_rate: Option<u32>,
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
        year: None,
        bitrate: None,
        sample_rate: None,
    };

    if let Ok(tag) = Tag::new().read_from_path(&file_path) {
        track.artist = tag.artist().map(|s| s.to_string());
        track.title = tag.title().map(|s| s.to_string());
        track.album = tag.album_title().map(|s| s.to_string());
        track.genre = tag.genre().map(|s| s.to_string());
        track.duration = tag.duration().unwrap_or(0.0);
        track.year = tag.year();
        
        // Check for artwork
        track.has_artwork = tag.album_cover().is_some();
    }
    
    // Extract bitrate for MP3 files
    // Use file size and duration for accurate average bitrate (works for both CBR and VBR)
    if track.file_type == "MP3" {
        // Get sample rate from MP3 frame headers
        if let Some(sample_rate) = extract_mp3_sample_rate(&file_path) {
            track.sample_rate = Some(sample_rate);
        }
        
        // Calculate bitrate from file size and duration (most accurate method)
        // This works correctly for both CBR and VBR MP3s
        if track.duration > 0.0 {
            // bitrate (bps) = (file_size_bytes * 8) / duration_seconds
            let calculated_bitrate = ((file_size as f64 * 8.0) / track.duration) as u32;
            track.bitrate = Some(round_to_standard_bitrate(calculated_bitrate));
        } else {
            // If no duration from tags, try to get it from mp3_metadata
            if let Some(duration) = get_mp3_duration(&file_path) {
                track.duration = duration;
                let calculated_bitrate = ((file_size as f64 * 8.0) / duration) as u32;
                track.bitrate = Some(round_to_standard_bitrate(calculated_bitrate));
            }
        }
    } else {
        // For other formats, set common defaults based on type
        track.sample_rate = match track.file_type.as_str() {
            "FLAC" | "WAV" | "AIFF" => Some(44100),
            "M4A" | "AAC" => Some(44100),
            _ => None,
        };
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

// Extract sample rate from MP3 frame headers
fn extract_mp3_sample_rate(path: &Path) -> Option<u32> {
    let metadata = mp3_metadata::read_from_file(path).ok()?;
    
    // Get sample rate from first frame
    if let Some(frame) = metadata.frames.first() {
        Some(frame.sampling_freq as u32)
    } else {
        None
    }
}

// Get duration from mp3_metadata (fallback when tags don't have it)
fn get_mp3_duration(path: &Path) -> Option<f64> {
    let metadata = mp3_metadata::read_from_file(path).ok()?;
    
    // mp3_metadata provides duration
    Some(metadata.duration.as_secs_f64())
}

// Round bitrate to nearest standard value
fn round_to_standard_bitrate(bitrate: u32) -> u32 {
    // Standard MP3 bitrates in bps
    let standard_bitrates = [
        8000, 16000, 24000, 32000, 40000, 48000, 56000, 64000,
        80000, 96000, 112000, 128000, 144000, 160000, 192000,
        224000, 256000, 320000
    ];
    
    // Find the closest standard bitrate
    standard_bitrates
        .iter()
        .min_by_key(|&&std_br| {
            let diff = if bitrate > std_br {
                bitrate - std_br
            } else {
                std_br - bitrate
            };
            diff
        })
        .copied()
        .unwrap_or(bitrate)
}

