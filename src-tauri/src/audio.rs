use crate::telemetry::TimedSpan;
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
    // #region agent log
    let perf_span = TimedSpan::new("get_track_metadata");
    // #endregion
    
    let file_path = Path::new(&path);
    
    if !file_path.exists() {
        // #region agent log
        perf_span.finish(Some(serde_json::json!({"error": "file_not_found", "path": path})));
        // #endregion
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
        // Performance optimization: Only read MP3 metadata if duration is missing from tags
        // This avoids redundant file reads (was reading 13MB files 3 times = major bottleneck!)
        // Note: Sample rate is optional, so we skip it if duration is already available
        if track.duration > 0.0 {
            // Duration available from tags - calculate bitrate without reading mp3_metadata
            // bitrate (bps) = (file_size_bytes * 8) / duration_seconds
            let calculated_bitrate = ((file_size as f64 * 8.0) / track.duration) as u32;
            track.bitrate = Some(round_to_standard_bitrate(calculated_bitrate));
        } else {
            // Duration missing from tags - read mp3_metadata once for both duration and sample rate
            if let Ok(mp3_meta) = mp3_metadata::read_from_file(&file_path) {
                // Use duration from mp3_metadata
                track.duration = mp3_meta.duration.as_secs_f64();
                let calculated_bitrate = ((file_size as f64 * 8.0) / track.duration) as u32;
                track.bitrate = Some(round_to_standard_bitrate(calculated_bitrate));
                
                // Also extract sample rate from the same read
                if let Some(frame) = mp3_meta.frames.first() {
                    track.sample_rate = Some(frame.sampling_freq as u32);
                }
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

    // #region agent log
    perf_span.finish(Some(serde_json::json!({
        "path": path,
        "file_type": track.file_type,
        "has_artwork": track.has_artwork,
        "duration": track.duration,
    })));
    // #endregion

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

// Note: extract_mp3_sample_rate and get_mp3_duration are no longer needed
// MP3 metadata is now read once in get_track_metadata to avoid multiple file reads
// (This was a major performance bottleneck - reading 13MB files 3 times!)

#[tauri::command]
pub fn set_track_genre(path: String, genre: String) -> Result<bool, String> {
    let file_path = Path::new(&path);

    if !file_path.exists() {
        return Err("File does not exist".to_string());
    }

    // Read existing tag
    let mut tag = Tag::new()
        .read_from_path(&file_path)
        .map_err(|e| format!("Failed to read audio tags: {}", e))?;

    // Set genre
    tag.set_genre(&genre);

    // Write back to file
    tag.write_to_path(&path)
        .map_err(|e| format!("Failed to write genre: {}", e))?;

    Ok(true)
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

