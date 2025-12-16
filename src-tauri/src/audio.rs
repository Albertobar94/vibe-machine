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
    
    // Extract bitrate and sample rate from MP3 files using proper frame analysis
    if track.file_type == "MP3" {
        if let Some((bitrate, sample_rate)) = extract_mp3_info(&file_path) {
            // Round to standard bitrate (320kbps, 192kbps, 128kbps, etc.)
            track.bitrate = Some(round_to_standard_bitrate(bitrate));
            track.sample_rate = Some(sample_rate);
        }
    } else {
        // For other formats, set common defaults based on type
        track.sample_rate = match track.file_type.as_str() {
            "FLAC" | "WAV" | "AIFF" => Some(44100),
            "M4A" | "AAC" => Some(44100),
            _ => None,
        };
    }
    
    // Fallback: Estimate duration if not available from tags
    if track.duration <= 0.0 && track.bitrate.is_some() {
        let bitrate = track.bitrate.unwrap() as f64;
        // duration = (file_size_bytes * 8) / bitrate_bps
        track.duration = (file_size as f64 * 8.0) / bitrate;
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

// Extract actual bitrate and sample rate from MP3 files
fn extract_mp3_info(path: &Path) -> Option<(u32, u32)> {
    // Read MP3 metadata directly from path
    let metadata = mp3_metadata::read_from_file(path).ok()?;
    
    // Get the actual bitrate from MP3 frames
    // mp3-metadata gives us frame-level information which is accurate
    let bitrate = if let Some(frame) = metadata.frames.first() {
        frame.bitrate as u32 * 1000 // Convert from kbps to bps
    } else {
        return None;
    };
    
    // Get sample rate
    let sample_rate = if let Some(frame) = metadata.frames.first() {
        frame.sampling_freq as u32
    } else {
        return None;
    };
    
    Some((bitrate, sample_rate))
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

