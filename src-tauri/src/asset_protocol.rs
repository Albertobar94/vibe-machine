use crate::audio::{get_track_metadata, TrackMetadata};
use crate::cache::{CachedTrack, TrackCache, TRACK_CACHE};
use crate::telemetry::TimedSpan;
use audiotags::Tag;
use serde_json;
use std::path::Path;
use std::time::{Instant, SystemTime};
use tauri::http::{Request, Response, ResponseBuilder};
use tracing::{debug, error, info, instrument, warn};

/// Helper to get short track ID for logging (first 8 chars)
fn short_id(track_id: &str) -> &str {
    &track_id[..8.min(track_id.len())]
}

/// Detect MIME type from image magic bytes
///
/// Checks the first few bytes of the image data to determine the format.
/// Supports JPEG, PNG, WebP, and GIF.
fn detect_mime_type(data: &[u8]) -> &'static str {
    if data.len() < 4 {
        return "application/octet-stream";
    }

    // JPEG: FF D8 FF
    if data[0] == 0xFF && data[1] == 0xD8 && data[2] == 0xFF {
        return "image/jpeg";
    }

    // PNG: 89 50 4E 47
    if data[0] == 0x89 && data[1] == 0x50 && data[2] == 0x4E && data[3] == 0x47 {
        return "image/png";
    }

    // WebP: 52 49 46 46 (RIFF)
    if data[0] == 0x52 && data[1] == 0x49 && data[2] == 0x46 && data[3] == 0x46 {
        // Check for WebP signature at offset 8
        if data.len() > 11 && data[8] == 0x57 && data[9] == 0x45 && data[10] == 0x42 && data[11] == 0x50 {
            return "image/webp";
        }
    }

    // GIF: 47 49 46 38
    if data[0] == 0x47 && data[1] == 0x49 && data[2] == 0x46 && data[3] == 0x38 {
        return "image/gif";
    }

    "application/octet-stream"
}

/// Load track from file system and cache it
///
/// Loads metadata, artwork, audio bytes, and Smart Play timestamps, then stores
/// everything in the cache for fast retrieval.
///
/// Uses a loading lock to prevent duplicate work when multiple threads try to
/// cache the same track simultaneously.
#[instrument(skip_all, fields(filepath = %filepath))]
pub fn load_and_cache_track(filepath: &str) -> Result<CachedTrack, String> {
    // #region agent log
    let perf_span = TimedSpan::new("load_and_cache_track");
    // #endregion
    
    let load_start = Instant::now();
    let track_id = TrackCache::generate_track_id(filepath);
    let track_id_short = short_id(&track_id);
    let filename = filepath.split('/').last().unwrap_or(filepath);

    // Check if already cached
    if let Ok(true) = TRACK_CACHE.contains(&track_id) {
        debug!(target: "load", track_id = track_id_short, filename, "Skipping - already cached");
        // Return cached track
        let cached = TRACK_CACHE
            .get(&track_id)
            .map_err(|e| format!("Cache read error: {}", e))?
            .ok_or_else(|| "Track disappeared from cache".to_string())?;
        // #region agent log
        perf_span.finish(Some(serde_json::json!({
            "track_id": track_id_short,
            "filename": filename,
            "already_cached": true,
        })));
        // #endregion
        return Ok(cached);
    }

    // Try to acquire loading lock (prevents duplicate work)
    match TRACK_CACHE.try_start_loading(&track_id) {
        Ok(true) => {
            // We got the lock, proceed with loading
            debug!(target: "load", track_id = track_id_short, filename, "Starting load (acquired lock)");
        }
        Ok(false) => {
            // Another thread is loading this track, skip
            debug!(target: "load", track_id = track_id_short, filename, "Skipping - another thread loading");
            // #region agent log
            perf_span.finish(Some(serde_json::json!({
                "track_id": track_id_short,
                "filename": filename,
                "error": "another_thread_loading",
            })));
            // #endregion
            return Err("Track is being loaded by another thread".to_string());
        }
        Err(e) => {
            return Err(format!("Failed to check loading status: {}", e));
        }
    }

    // Load metadata
    let metadata_start = Instant::now();
    let metadata = match get_track_metadata(filepath.to_string()) {
        Ok(m) => {
            debug!(target: "load", track_id = track_id_short, duration_ms = metadata_start.elapsed().as_millis() as u64, "Metadata loaded");
            m
        }
        Err(e) => {
            let _ = TRACK_CACHE.finish_loading(&track_id);
            error!(target: "load", track_id = track_id_short, error = %e, "Failed to load metadata");
            return Err(format!("Failed to load metadata: {}", e));
        }
    };

    // Load artwork (raw bytes)
    let artwork_start = Instant::now();
    let (artwork, artwork_mime) = match load_artwork_bytes(filepath) {
        Ok(result) => {
            let artwork_kb = result.0.as_ref().map(|a| a.len() / 1024).unwrap_or(0);
            debug!(target: "load", track_id = track_id_short, artwork_kb, duration_ms = artwork_start.elapsed().as_millis() as u64, "Artwork loaded");
            result
        }
        Err(e) => {
            let _ = TRACK_CACHE.finish_loading(&track_id);
            error!(target: "load", track_id = track_id_short, error = %e, "Failed to load artwork");
            return Err(e);
        }
    };

    // Load audio (raw bytes)
    let audio_start = Instant::now();
    let (audio_data, audio_mime) = match load_audio_bytes(filepath) {
        Ok(result) => {
            let audio_mb = result.0.len() as f64 / 1_000_000.0;
            debug!(target: "load", track_id = track_id_short, audio_mb, duration_ms = audio_start.elapsed().as_millis() as u64, "Audio loaded");
            result
        }
        Err(e) => {
            let _ = TRACK_CACHE.finish_loading(&track_id);
            error!(target: "load", track_id = track_id_short, error = %e, "Failed to load audio");
            return Err(e);
        }
    };

    // Create cached track
    let cached_track = CachedTrack {
        track_id: track_id.clone(),
        filepath: filepath.to_string(),
        metadata,
        artwork,
        artwork_mime,
        audio_data: Some(audio_data),
        audio_mime,
        smart_play_timestamps: vec![], // Frontend calculates in real-time
        cached_at: SystemTime::now(),
        last_accessed: SystemTime::now(),
    };

    // Insert into cache
    let result = TRACK_CACHE
        .insert(cached_track.clone())
        .map_err(|e| format!("Failed to cache track: {}", e));

    // Release loading lock
    let _ = TRACK_CACHE.finish_loading(&track_id);

    let total_mb = cached_track.audio_data.as_ref().map(|d| d.len()).unwrap_or(0) as f64 / 1_000_000.0;
    info!(
        target: "load",
        track_id = track_id_short,
        filename,
        total_mb,
        duration_ms = load_start.elapsed().as_millis() as u64,
        "Track load complete"
    );

    // #region agent log
    perf_span.finish(Some(serde_json::json!({
        "track_id": track_id_short,
        "filename": filename,
        "total_mb": total_mb,
    })));
    // #endregion

    result?;
    Ok(cached_track)
}

/// Load artwork as raw bytes from file
fn load_artwork_bytes(filepath: &str) -> Result<(Option<Vec<u8>>, Option<String>), String> {
    let file_path = Path::new(filepath);

    if !file_path.exists() {
        return Ok((None, None));
    }

    if let Ok(tag) = Tag::new().read_from_path(&file_path) {
        if let Some(artwork) = tag.album_cover() {
            let bytes = artwork.data.to_vec();
            let mime = detect_mime_type(&bytes);
            return Ok((Some(bytes), Some(mime.to_string())));
        }
    }

    Ok((None, None))
}

/// Load audio file as raw bytes
fn load_audio_bytes(filepath: &str) -> Result<(Vec<u8>, String), String> {
    let path = Path::new(filepath);

    if !path.exists() {
        return Err(format!("File not found: {}", filepath));
    }

    // Read entire file into memory
    let audio_data = std::fs::read(path)
        .map_err(|e| format!("Failed to read audio file: {}", e))?;

    // Detect MIME type from file extension
    let mime = detect_audio_mime_type(filepath);

    Ok((audio_data, mime))
}

/// Detect audio MIME type from file extension
fn detect_audio_mime_type(filepath: &str) -> String {
    let path = Path::new(filepath);
    let extension = path.extension()
        .and_then(|e| e.to_str())
        .unwrap_or("");

    match extension.to_lowercase().as_str() {
        "mp3" => "audio/mpeg",
        "flac" => "audio/flac",
        "wav" => "audio/wav",
        "m4a" | "aac" => "audio/mp4",
        "aiff" | "aif" => "audio/aiff",
        "ogg" => "audio/ogg",
        _ => "application/octet-stream",
    }.to_string()
}

/// Handle asset protocol requests
///
/// Routes:
/// - asset://artwork/{track_id} - Serve artwork as binary stream
/// - asset://audio/{filepath} - Serve audio file (existing Tauri functionality)
/// - asset://metadata/{track_id} - Serve track metadata as JSON
pub fn handle_asset_request(request: &Request) -> Result<Response, Box<dyn std::error::Error>> {
    // #region agent log
    let perf_span = TimedSpan::new("asset_request");
    // #endregion
    
    let request_start = Instant::now();
    let uri = request.uri().to_string();

    // Remove protocol prefix and split path
    let path = uri.trim_start_matches("asset://");
    let parts: Vec<&str> = path.split('/').collect();

    if parts.is_empty() {
        warn!(target: "asset", uri = %uri, "Bad request - empty path");
        return ResponseBuilder::new()
            .status(400)
            .header("Access-Control-Allow-Origin", "*")
            .body(b"Bad Request: Empty path".to_vec());
    }

    let resource_type = parts[0];
    let track_id_short = if parts.len() > 1 { short_id(parts[1]) } else { "?" };
    debug!(target: "asset", resource_type, track_id = track_id_short, "Asset request");

    let result = match parts[0] {
        "artwork" => handle_artwork_request(&parts[1..]),
        "audio" => handle_audio_request(&parts[1..]),
        "metadata" => handle_metadata_request(&parts[1..]),
        _ => {
            warn!(target: "asset", resource_type, duration_ms = request_start.elapsed().as_millis() as u64, "Unknown resource type");
            return ResponseBuilder::new()
                .status(404)
                .header("Access-Control-Allow-Origin", "*")
                .body(b"Not Found: Unknown resource type".to_vec());
        }
    };

    // Log response status
    let status_code = if let Ok(ref response) = result {
        let status = response.status();
        let size_kb = response.body().len() / 1024;
        debug!(
            target: "asset",
            resource_type,
            status = %status,
            size_kb,
            duration_ms = request_start.elapsed().as_millis() as u64,
            "Asset response"
        );
        status.as_u16()
    } else {
        0
    };

    // #region agent log
    perf_span.finish(Some(serde_json::json!({
        "resource_type": resource_type,
        "track_id": track_id_short,
        "status_code": status_code,
        "uri": uri,
    })));
    // #endregion

    result
}

/// Handle artwork requests
///
/// Path format: /artwork/{track_id}
/// Returns: Binary image data with appropriate MIME type
fn handle_artwork_request(parts: &[&str]) -> Result<Response, Box<dyn std::error::Error>> {
    if parts.is_empty() {
        return ResponseBuilder::new()
            .status(400)
            .header("Access-Control-Allow-Origin", "*")
            .body(b"Bad Request: Missing track ID".to_vec());
    }

    let track_id = parts[0];

    // Try to get from cache first
    match TRACK_CACHE.get(&track_id.to_string()) {
        Ok(Some(cached_track)) => {
            // Cache hit
            if let (Some(artwork), Some(mime)) = (&cached_track.artwork, &cached_track.artwork_mime) {
                return ResponseBuilder::new()
                    .status(200)
                    .header("Content-Type", mime)
                    .header("Cache-Control", "public, max-age=31536000") // Cache for 1 year
                    .header("Access-Control-Allow-Origin", "*")
                    .body(artwork.clone());
            } else {
                // Track in cache but no artwork
                return ResponseBuilder::new()
                    .status(404)
                    .header("Access-Control-Allow-Origin", "*")
                    .body(b"Not Found: Track has no artwork".to_vec());
            }
        }
        Ok(None) => {
            // Cache miss - return 404, let prefetch handle loading
            // This is intentional - we don't block on cache misses
            return ResponseBuilder::new()
                .status(404)
                .header("Access-Control-Allow-Origin", "*")
                .body(b"Not Found: Track not in cache".to_vec());
        }
        Err(e) => {
            error!(target: "asset", error = %e, "Cache error in artwork request");
            return ResponseBuilder::new()
                .status(500)
                .header("Access-Control-Allow-Origin", "*")
                .body(format!("Internal Server Error: {}", e).into_bytes());
        }
    }
}

/// Handle audio requests
///
/// Path format: /audio/{track_id}
/// Returns: Binary audio data with appropriate MIME type
fn handle_audio_request(parts: &[&str]) -> Result<Response, Box<dyn std::error::Error>> {
    if parts.is_empty() {
        return ResponseBuilder::new()
            .status(400)
            .header("Access-Control-Allow-Origin", "*")
            .body(b"Bad Request: Missing track ID".to_vec());
    }

    let track_id = parts[0];

    // Try to get from cache
    match TRACK_CACHE.get(&track_id.to_string()) {
        Ok(Some(cached_track)) => {
            // Cache hit
            if let Some(audio_data) = &cached_track.audio_data {
                return ResponseBuilder::new()
                    .status(200)
                    .header("Content-Type", &cached_track.audio_mime)
                    .header("Accept-Ranges", "bytes")
                    .header("Cache-Control", "public, max-age=31536000")
                    .header("Access-Control-Allow-Origin", "*")
                    .body(audio_data.clone());
            } else {
                // Track in cache but no audio data
                return ResponseBuilder::new()
                    .status(404)
                    .header("Access-Control-Allow-Origin", "*")
                    .body(b"Not Found: Track has no audio data".to_vec());
            }
        }
        Ok(None) => {
            // Cache miss - return 404, let prefetch handle loading
            return ResponseBuilder::new()
                .status(404)
                .header("Access-Control-Allow-Origin", "*")
                .body(b"Not Found: Track not in cache".to_vec());
        }
        Err(e) => {
            error!(target: "asset", error = %e, "Cache error in audio request");
            return ResponseBuilder::new()
                .status(500)
                .header("Access-Control-Allow-Origin", "*")
                .body(format!("Internal Server Error: {}", e).into_bytes());
        }
    }
}

/// Handle metadata requests
///
/// Path format: /metadata/{track_id}
/// Returns: JSON with metadata and trackId
fn handle_metadata_request(parts: &[&str]) -> Result<Response, Box<dyn std::error::Error>> {
    if parts.is_empty() {
        return ResponseBuilder::new()
            .status(400)
            .header("Access-Control-Allow-Origin", "*")
            .body(b"Bad Request: Missing track ID".to_vec());
    }

    let track_id = parts[0];

    // Try to get from cache
    match TRACK_CACHE.get(&track_id.to_string()) {
        Ok(Some(cached_track)) => {
            // Cache hit - return metadata as JSON
            let response = serde_json::json!({
                "metadata": cached_track.metadata,
                "trackId": cached_track.track_id,
            });
            let json_bytes = serde_json::to_vec(&response)
                .map_err(|e| format!("JSON serialization error: {}", e))?;

            ResponseBuilder::new()
                .status(200)
                .header("Content-Type", "application/json")
                .header("Cache-Control", "public, max-age=31536000")
                .header("Access-Control-Allow-Origin", "*")
                .body(json_bytes)
        }
        Ok(None) => {
            // Cache miss - return 404
            ResponseBuilder::new()
                .status(404)
                .header("Access-Control-Allow-Origin", "*")
                .body(b"Not Found: Track not in cache".to_vec())
        }
        Err(e) => {
            error!(target: "asset", error = %e, "Cache error in metadata request");
            ResponseBuilder::new()
                .status(500)
                .header("Access-Control-Allow-Origin", "*")
                .body(format!("Internal Server Error: {}", e).into_bytes())
        }
    }
}

/// Tauri command to manually load and cache a track
///
/// This is used by the frontend to explicitly request a track be cached.
/// The prefetch system will use this internally.
#[tauri::command]
#[instrument(skip_all, fields(filepath = %filepath))]
pub fn cache_track(filepath: String) -> Result<String, String> {
    let cached_track = load_and_cache_track(&filepath)?;
    Ok(cached_track.track_id)
}

/// Tauri command to get cached metadata (or load if not cached)
///
/// Falls back to loading from disk if not in cache, then caches the result.
#[tauri::command]
#[instrument(skip_all, fields(filepath = %filepath))]
pub fn get_track_metadata_cached(filepath: String) -> Result<TrackMetadata, String> {
    let track_id = TrackCache::generate_track_id(&filepath);

    // Try cache first
    match TRACK_CACHE.get(&track_id) {
        Ok(Some(cached_track)) => {
            // Cache hit
            Ok(cached_track.metadata)
        }
        Ok(None) => {
            // Cache miss - load and cache
            let cached_track = load_and_cache_track(&filepath)?;
            Ok(cached_track.metadata)
        }
        Err(e) => {
            // Cache error - fall back to direct load
            warn!(target: "asset", error = %e, "Cache error, falling back to direct load");
            get_track_metadata(filepath)
        }
    }
}

/// Tauri command to get track ID from filepath
///
/// Useful for frontend to construct asset:// URLs
#[tauri::command]
pub fn get_track_id(filepath: String) -> Result<String, String> {
    Ok(TrackCache::generate_track_id(&filepath))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_detect_mime_type_jpeg() {
        let jpeg_header = vec![0xFF, 0xD8, 0xFF, 0xE0];
        assert_eq!(detect_mime_type(&jpeg_header), "image/jpeg");
    }

    #[test]
    fn test_detect_mime_type_png() {
        let png_header = vec![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
        assert_eq!(detect_mime_type(&png_header), "image/png");
    }

    #[test]
    fn test_detect_mime_type_webp() {
        let webp_header = vec![
            0x52, 0x49, 0x46, 0x46, // RIFF
            0x00, 0x00, 0x00, 0x00, // File size (placeholder)
            0x57, 0x45, 0x42, 0x50, // WEBP
        ];
        assert_eq!(detect_mime_type(&webp_header), "image/webp");
    }

    #[test]
    fn test_detect_mime_type_gif() {
        let gif_header = vec![0x47, 0x49, 0x46, 0x38, 0x39, 0x61];
        assert_eq!(detect_mime_type(&gif_header), "image/gif");
    }

    #[test]
    fn test_detect_mime_type_unknown() {
        let unknown = vec![0x00, 0x01, 0x02, 0x03];
        assert_eq!(detect_mime_type(&unknown), "application/octet-stream");
    }

    #[test]
    fn test_detect_mime_type_short_data() {
        let short = vec![0xFF, 0xD8];
        assert_eq!(detect_mime_type(&short), "application/octet-stream");
    }

    #[test]
    fn test_get_track_id() {
        let result = get_track_id("/path/to/track.mp3".to_string());
        assert!(result.is_ok());
        assert_eq!(result.unwrap().len(), 64); // SHA256 hex length
    }
}
