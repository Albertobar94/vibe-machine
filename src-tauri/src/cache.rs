use crate::audio::TrackMetadata;
use crate::errors::AppError;
use crate::telemetry::TimedSpan;
use lru::LruCache;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::HashSet;
use std::num::NonZeroUsize;
use std::sync::{Arc, RwLock};
use std::time::{Instant, SystemTime};
use tracing::{debug, info, instrument, warn};

/// Helper to get short track ID for logging (first 8 chars)
fn short_id(track_id: &str) -> &str {
    &track_id[..8.min(track_id.len())]
}

/// Track ID type (SHA256 hash of filepath)
pub type TrackId = String;

/// Cached track data structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CachedTrack {
    pub track_id: TrackId,
    pub filepath: String,
    pub metadata: TrackMetadata,
    pub artwork: Option<Vec<u8>>,
    pub artwork_mime: Option<String>,
    pub audio_data: Option<Vec<u8>>,
    pub audio_mime: String,
    pub smart_play_timestamps: Vec<u32>,
    pub cached_at: SystemTime,
    pub last_accessed: SystemTime,
}

/// Cache metrics for monitoring
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct CacheMetrics {
    pub hits: u64,
    pub misses: u64,
    pub evictions: u64,
    pub inserts: u64,
    pub current_size: usize,
    pub max_size: usize,
    pub total_audio_bytes: u64,
    pub total_artwork_bytes: u64,
}

impl CacheMetrics {
    #[allow(dead_code)]
    pub fn hit_rate(&self) -> f64 {
        let total = self.hits + self.misses;
        if total == 0 {
            0.0
        } else {
            self.hits as f64 / total as f64
        }
    }
}

/// Thread-safe LRU cache for tracks
pub struct TrackCache {
    cache: Arc<RwLock<LruCache<TrackId, CachedTrack>>>,
    metrics: Arc<RwLock<CacheMetrics>>,
    /// Track IDs currently being loaded (prevents duplicate work)
    loading: Arc<RwLock<HashSet<TrackId>>>,
    max_size: usize,
}

impl TrackCache {
    /// Create a new track cache with specified maximum size
    pub fn new(max_size: usize) -> Self {
        let capacity = NonZeroUsize::new(max_size).expect("Cache size must be non-zero");
        Self {
            cache: Arc::new(RwLock::new(LruCache::new(capacity))),
            metrics: Arc::new(RwLock::new(CacheMetrics {
                max_size,
                ..Default::default()
            })),
            loading: Arc::new(RwLock::new(HashSet::new())),
            max_size,
        }
    }

    /// Try to start loading a track. Returns true if we acquired the lock,
    /// false if another thread is already loading this track.
    pub fn try_start_loading(&self, track_id: &TrackId) -> Result<bool, AppError> {
        let mut loading = self
            .loading
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        if loading.contains(track_id) {
            // Another thread is already loading this track
            Ok(false)
        } else {
            loading.insert(track_id.clone());
            Ok(true)
        }
    }

    /// Mark a track as done loading (success or failure)
    pub fn finish_loading(&self, track_id: &TrackId) -> Result<(), AppError> {
        let mut loading = self
            .loading
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        loading.remove(track_id);
        Ok(())
    }


    /// Generate track ID from filepath using SHA256
    pub fn generate_track_id(filepath: &str) -> TrackId {
        let mut hasher = Sha256::new();
        hasher.update(filepath.as_bytes());
        format!("{:x}", hasher.finalize())
    }

    /// Insert or update a track in the cache
    pub fn insert(&self, track: CachedTrack) -> Result<(), AppError> {
        // #region agent log
        let perf_span = TimedSpan::new("cache_insert");
        // #endregion
        
        let start = Instant::now();
        let track_id_short = short_id(&track.track_id).to_string();

        let mut cache = self
            .cache
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        let mut metrics = self
            .metrics
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        // Calculate memory usage for incoming track
        let audio_bytes = track.audio_data.as_ref().map(|d| d.len() as u64).unwrap_or(0);
        let artwork_bytes = track.artwork.as_ref().map(|d| d.len() as u64).unwrap_or(0);
        let audio_mb = audio_bytes as f64 / 1_000_000.0;

        // Check if eviction will occur
        if cache.len() >= self.max_size && !cache.contains(&track.track_id) {
            metrics.evictions += 1;
            // Subtract evicted track's memory
            if let Some((evicted_id, evicted)) = cache.peek_lru() {
                let evicted_short = short_id(evicted_id);
                debug!(target: "cache", evicted = evicted_short, new = %track_id_short, "Evicting track to make room");
                metrics.total_audio_bytes -= evicted.audio_data.as_ref().map(|d| d.len() as u64).unwrap_or(0);
                metrics.total_artwork_bytes -= evicted.artwork.as_ref().map(|d| d.len() as u64).unwrap_or(0);
            }
        }

        cache.put(track.track_id.clone(), track);
        metrics.inserts += 1;
        metrics.current_size = cache.len();
        metrics.total_audio_bytes += audio_bytes;
        metrics.total_artwork_bytes += artwork_bytes;

        debug!(
            target: "cache",
            track_id = %track_id_short,
            audio_mb,
            size = metrics.current_size,
            max = self.max_size,
            duration_ms = start.elapsed().as_millis() as u64,
            "Track inserted"
        );

        // #region agent log
        perf_span.finish(Some(serde_json::json!({
            "track_id": track_id_short,
            "audio_mb": audio_mb,
            "cache_size": metrics.current_size,
            "max_size": self.max_size,
            "evicted": cache.len() >= self.max_size,
        })));
        // #endregion

        Ok(())
    }

    /// Get a track from the cache
    pub fn get(&self, track_id: &TrackId) -> Result<Option<CachedTrack>, AppError> {
        // #region agent log
        let perf_span = TimedSpan::new("cache_get");
        // #endregion
        
        let start = Instant::now();
        let track_id_short = short_id(track_id);

        let mut cache = self
            .cache
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        let mut metrics = self
            .metrics
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        if let Some(track) = cache.get(track_id) {
            metrics.hits += 1;

            // Update last accessed time
            let mut updated_track = track.clone();
            updated_track.last_accessed = SystemTime::now();

            debug!(
                target: "cache",
                track_id = track_id_short,
                duration_ms = start.elapsed().as_millis() as u64,
                hits = metrics.hits,
                misses = metrics.misses,
                "Cache HIT"
            );

            // #region agent log
            perf_span.finish(Some(serde_json::json!({
                "track_id": track_id_short,
                "hit": true,
                "hits": metrics.hits,
                "misses": metrics.misses,
            })));
            // #endregion

            Ok(Some(updated_track))
        } else {
            metrics.misses += 1;
            debug!(
                target: "cache",
                track_id = track_id_short,
                hits = metrics.hits,
                misses = metrics.misses,
                "Cache MISS"
            );
            
            // #region agent log
            perf_span.finish(Some(serde_json::json!({
                "track_id": track_id_short,
                "hit": false,
                "hits": metrics.hits,
                "misses": metrics.misses,
            })));
            // #endregion
            
            Ok(None)
        }
    }

    /// Get track by filepath (generates ID internally)
    #[allow(dead_code)]
    pub fn get_by_filepath(&self, filepath: &str) -> Result<Option<CachedTrack>, AppError> {
        let track_id = Self::generate_track_id(filepath);
        self.get(&track_id)
    }

    /// Check if a track exists in cache
    pub fn contains(&self, track_id: &TrackId) -> Result<bool, AppError> {
        let cache = self
            .cache
            .read()
            .map_err(|_| AppError::CacheLockFailed)?;

        Ok(cache.contains(track_id))
    }

    /// Check if filepath is cached
    pub fn contains_filepath(&self, filepath: &str) -> Result<bool, AppError> {
        let track_id = Self::generate_track_id(filepath);
        self.contains(&track_id)
    }

    /// Remove a track from cache
    #[allow(dead_code)]
    pub fn remove(&self, track_id: &TrackId) -> Result<Option<CachedTrack>, AppError> {
        let mut cache = self
            .cache
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        let mut metrics = self
            .metrics
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        if let Some(track) = cache.pop(track_id) {
            metrics.current_size = cache.len();
            Ok(Some(track))
        } else {
            Ok(None)
        }
    }

    /// Clear all cached tracks
    pub fn clear(&self) -> Result<(), AppError> {
        let mut cache = self
            .cache
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        let mut metrics = self
            .metrics
            .write()
            .map_err(|_| AppError::CacheLockFailed)?;

        let old_size = cache.len();
        let old_audio_mb = metrics.total_audio_bytes as f64 / 1_000_000.0;

        info!(target: "cache", tracks = old_size, audio_mb = old_audio_mb, "Clearing cache");

        cache.clear();
        metrics.current_size = 0;
        metrics.total_audio_bytes = 0;
        metrics.total_artwork_bytes = 0;

        info!(target: "cache", cleared_tracks = old_size, "Cache cleared");

        Ok(())
    }

    /// Get current cache metrics
    pub fn metrics(&self) -> Result<CacheMetrics, AppError> {
        let metrics = self
            .metrics
            .read()
            .map_err(|_| AppError::CacheLockFailed)?;

        Ok(metrics.clone())
    }

    /// Get current cache size
    pub fn len(&self) -> Result<usize, AppError> {
        let cache = self
            .cache
            .read()
            .map_err(|_| AppError::CacheLockFailed)?;

        Ok(cache.len())
    }

    /// Check if cache is empty
    #[allow(dead_code)]
    pub fn is_empty(&self) -> Result<bool, AppError> {
        let cache = self
            .cache
            .read()
            .map_err(|_| AppError::CacheLockFailed)?;

        Ok(cache.is_empty())
    }

    /// Get all track IDs currently in cache (for debugging/monitoring)
    #[allow(dead_code)]
    pub fn track_ids(&self) -> Result<Vec<TrackId>, AppError> {
        let cache = self
            .cache
            .read()
            .map_err(|_| AppError::CacheLockFailed)?;

        Ok(cache.iter().map(|(id, _)| id.clone()).collect())
    }
}

lazy_static::lazy_static! {
    /// Global track cache instance (50 tracks for audio caching)
    /// Increased from 25 to handle rapid navigation without cache eviction
    pub static ref TRACK_CACHE: TrackCache = TrackCache::new(50);
}

/// Tauri command to get cache metrics
#[tauri::command]
#[instrument]
pub fn get_cache_metrics() -> Result<CacheMetrics, String> {
    TRACK_CACHE
        .metrics()
        .map_err(|e| e.to_string())
}

/// Tauri command to clear cache
#[tauri::command]
#[instrument]
pub fn clear_cache() -> Result<(), String> {
    TRACK_CACHE
        .clear()
        .map_err(|e| e.to_string())
}

/// Tauri command to get cache size
#[tauri::command]
pub fn get_cache_size() -> Result<usize, String> {
    TRACK_CACHE
        .len()
        .map_err(|e| e.to_string())
}

/// Tauri command to check if track is cached
#[tauri::command]
pub fn is_track_cached(filepath: String) -> Result<bool, String> {
    TRACK_CACHE
        .contains_filepath(&filepath)
        .map_err(|e| e.to_string())
}

/// Tauri command to ensure a track is FULLY cached (metadata + artwork + audio)
///
/// Called as safety net when cache miss occurs (should be rare).
/// This guarantees audio and artwork are available before playback.
#[tauri::command]
pub fn ensure_track_cached(filepath: String) -> Result<(), String> {
    use crate::asset_protocol::load_and_cache_track;

    load_and_cache_track(&filepath)
        .map(|_| ())
        .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn create_test_track(filepath: &str) -> CachedTrack {
        let track_id = TrackCache::generate_track_id(filepath);
        CachedTrack {
            track_id,
            filepath: filepath.to_string(),
            metadata: TrackMetadata {
                filepath: filepath.to_string(),
                artist: Some("Test Artist".to_string()),
                title: Some("Test Track".to_string()),
                album: None,
                genre: None,
                key: None,
                bpm: None,
                duration: 180.0,
                file_size: 5000000,
                file_type: "MP3".to_string(),
                has_artwork: true,
                year: Some(2024),
                bitrate: Some(320000),
                sample_rate: Some(44100),
            },
            artwork: Some(vec![0xFF, 0xD8, 0xFF]), // JPEG signature
            artwork_mime: Some("image/jpeg".to_string()),
            audio_data: Some(vec![0; 5000000]), // 5MB mock audio data
            audio_mime: "audio/mpeg".to_string(),
            smart_play_timestamps: vec![0, 30, 60, 90],
            cached_at: SystemTime::now(),
            last_accessed: SystemTime::now(),
        }
    }

    #[test]
    fn test_track_id_generation() {
        let id1 = TrackCache::generate_track_id("/path/to/track.mp3");
        let id2 = TrackCache::generate_track_id("/path/to/track.mp3");
        let id3 = TrackCache::generate_track_id("/path/to/other.mp3");

        assert_eq!(id1, id2, "Same filepath should generate same ID");
        assert_ne!(id1, id3, "Different filepaths should generate different IDs");
        assert_eq!(id1.len(), 64, "SHA256 hash should be 64 hex chars");
    }

    #[test]
    fn test_cache_insert_and_get() {
        let cache = TrackCache::new(5);
        let track = create_test_track("/test/track1.mp3");
        let track_id = track.track_id.clone();

        cache.insert(track.clone()).unwrap();

        let retrieved = cache.get(&track_id).unwrap();
        assert!(retrieved.is_some());
        assert_eq!(retrieved.unwrap().filepath, "/test/track1.mp3");
    }

    #[test]
    fn test_cache_lru_eviction() {
        let cache = TrackCache::new(3);

        // Insert 3 tracks (fills cache)
        for i in 1..=3 {
            let track = create_test_track(&format!("/test/track{}.mp3", i));
            cache.insert(track).unwrap();
        }

        assert_eq!(cache.len().unwrap(), 3);

        // Insert 4th track (should evict track1)
        let track4 = create_test_track("/test/track4.mp3");
        cache.insert(track4).unwrap();

        assert_eq!(cache.len().unwrap(), 3);

        // Track1 should be evicted
        let track1_id = TrackCache::generate_track_id("/test/track1.mp3");
        assert!(!cache.contains(&track1_id).unwrap());

        // Track4 should exist
        let track4_id = TrackCache::generate_track_id("/test/track4.mp3");
        assert!(cache.contains(&track4_id).unwrap());
    }

    #[test]
    fn test_cache_metrics() {
        let cache = TrackCache::new(5);
        let track = create_test_track("/test/track.mp3");
        let track_id = track.track_id.clone();

        cache.insert(track).unwrap();

        // First get - cache hit
        cache.get(&track_id).unwrap();

        // Second get - cache hit
        cache.get(&track_id).unwrap();

        // Get non-existent - cache miss
        cache.get(&"nonexistent".to_string()).unwrap();

        let metrics = cache.metrics().unwrap();
        assert_eq!(metrics.hits, 2);
        assert_eq!(metrics.misses, 1);
        assert_eq!(metrics.inserts, 1);
        assert_eq!(metrics.current_size, 1);
        assert_eq!(metrics.hit_rate(), 2.0 / 3.0);
    }

    #[test]
    fn test_cache_clear() {
        let cache = TrackCache::new(5);

        for i in 1..=3 {
            let track = create_test_track(&format!("/test/track{}.mp3", i));
            cache.insert(track).unwrap();
        }

        assert_eq!(cache.len().unwrap(), 3);

        cache.clear().unwrap();

        assert_eq!(cache.len().unwrap(), 0);
        assert!(cache.is_empty().unwrap());
    }

    #[test]
    fn test_get_by_filepath() {
        let cache = TrackCache::new(5);
        let track = create_test_track("/test/track.mp3");

        cache.insert(track.clone()).unwrap();

        let retrieved = cache.get_by_filepath("/test/track.mp3").unwrap();
        assert!(retrieved.is_some());
        assert_eq!(retrieved.unwrap().filepath, "/test/track.mp3");
    }
}
