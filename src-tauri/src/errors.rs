use serde::{Deserialize, Serialize};
use std::fmt;

/// Application-wide error types for VibeMachine
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "code", content = "details")]
pub enum AppError {
    // File System Errors
    #[serde(rename = "FILE_NOT_FOUND")]
    FileNotFound { path: String },

    #[serde(rename = "FOLDER_NOT_FOUND")]
    FolderNotFound { path: String },

    #[serde(rename = "PERMISSION_DENIED")]
    PermissionDenied { path: String, operation: String },

    #[serde(rename = "PATH_INVALID")]
    PathInvalid { path: String, reason: String },

    #[serde(rename = "CREATE_DIR_FAILED")]
    CreateDirFailed { path: String, reason: String },

    #[serde(rename = "MOVE_FAILED")]
    MoveFailed { source: String, dest: String, reason: String },

    #[serde(rename = "TRASH_FAILED")]
    TrashFailed { path: String, reason: String },

    // Audio Errors
    #[serde(rename = "AUDIO_READ_FAILED")]
    AudioReadFailed { path: String, reason: String },

    #[serde(rename = "AUDIO_WRITE_FAILED")]
    AudioWriteFailed { path: String, reason: String },

    #[serde(rename = "METADATA_READ_FAILED")]
    MetadataReadFailed { path: String, reason: String },

    #[serde(rename = "ARTWORK_REMOVE_FAILED")]
    ArtworkRemoveFailed { path: String, reason: String },

    // History Errors
    #[serde(rename = "HISTORY_READ_FAILED")]
    HistoryReadFailed { reason: String },

    #[serde(rename = "HISTORY_WRITE_FAILED")]
    HistoryWriteFailed { reason: String },

    #[serde(rename = "HISTORY_LOCK_FAILED")]
    HistoryLockFailed,

    #[serde(rename = "HASH_FAILED")]
    HashFailed { path: String },

    // Database Errors (for SQLite migration)
    #[serde(rename = "DB_CONNECTION_FAILED")]
    DbConnectionFailed { reason: String },

    #[serde(rename = "DB_QUERY_FAILED")]
    DbQueryFailed { operation: String, reason: String },

    #[serde(rename = "DB_MIGRATION_FAILED")]
    DbMigrationFailed { reason: String },

    // Scan Errors
    #[serde(rename = "SCAN_CANCELLED")]
    ScanCancelled,

    #[serde(rename = "SCAN_FAILED")]
    ScanFailed { path: String, reason: String },

    // Cache Errors
    #[serde(rename = "CACHE_NOT_FOUND")]
    CacheNotFound { track_id: String },

    #[serde(rename = "CACHE_LOCK_FAILED")]
    CacheLockFailed,

    #[serde(rename = "CACHE_EVICTION_FAILED")]
    CacheEvictionFailed { reason: String },

    #[serde(rename = "CACHE_INSERT_FAILED")]
    CacheInsertFailed { track_id: String, reason: String },

    // Generic Errors
    #[serde(rename = "INTERNAL_ERROR")]
    InternalError { reason: String },
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            AppError::FileNotFound { path } => {
                write!(f, "File not found: {}", path)
            }
            AppError::FolderNotFound { path } => {
                write!(f, "Folder not found: {}", path)
            }
            AppError::PermissionDenied { path, operation } => {
                write!(f, "Permission denied for {} on: {}", operation, path)
            }
            AppError::PathInvalid { path, reason } => {
                write!(f, "Invalid path '{}': {}", path, reason)
            }
            AppError::CreateDirFailed { path, reason } => {
                write!(f, "Failed to create directory '{}': {}", path, reason)
            }
            AppError::MoveFailed { source, dest, reason } => {
                write!(f, "Failed to move '{}' to '{}': {}", source, dest, reason)
            }
            AppError::TrashFailed { path, reason } => {
                write!(f, "Failed to trash '{}': {}", path, reason)
            }
            AppError::AudioReadFailed { path, reason } => {
                write!(f, "Failed to read audio file '{}': {}", path, reason)
            }
            AppError::AudioWriteFailed { path, reason } => {
                write!(f, "Failed to write audio file '{}': {}", path, reason)
            }
            AppError::MetadataReadFailed { path, reason } => {
                write!(f, "Failed to read metadata from '{}': {}", path, reason)
            }
            AppError::ArtworkRemoveFailed { path, reason } => {
                write!(f, "Failed to remove artwork from '{}': {}", path, reason)
            }
            AppError::HistoryReadFailed { reason } => {
                write!(f, "Failed to read history: {}", reason)
            }
            AppError::HistoryWriteFailed { reason } => {
                write!(f, "Failed to write history: {}", reason)
            }
            AppError::HistoryLockFailed => {
                write!(f, "Failed to acquire history lock")
            }
            AppError::HashFailed { path } => {
                write!(f, "Failed to hash file: {}", path)
            }
            AppError::DbConnectionFailed { reason } => {
                write!(f, "Database connection failed: {}", reason)
            }
            AppError::DbQueryFailed { operation, reason } => {
                write!(f, "Database {} failed: {}", operation, reason)
            }
            AppError::DbMigrationFailed { reason } => {
                write!(f, "Database migration failed: {}", reason)
            }
            AppError::ScanCancelled => {
                write!(f, "Folder scan was cancelled")
            }
            AppError::ScanFailed { path, reason } => {
                write!(f, "Failed to scan folder '{}': {}", path, reason)
            }
            AppError::CacheNotFound { track_id } => {
                write!(f, "Track not found in cache: {}", track_id)
            }
            AppError::CacheLockFailed => {
                write!(f, "Failed to acquire cache lock")
            }
            AppError::CacheEvictionFailed { reason } => {
                write!(f, "Cache eviction failed: {}", reason)
            }
            AppError::CacheInsertFailed { track_id, reason } => {
                write!(f, "Failed to insert track '{}' into cache: {}", track_id, reason)
            }
            AppError::InternalError { reason } => {
                write!(f, "Internal error: {}", reason)
            }
        }
    }
}

impl std::error::Error for AppError {}

// Convert from std::io::Error
impl From<std::io::Error> for AppError {
    fn from(err: std::io::Error) -> Self {
        AppError::InternalError {
            reason: err.to_string(),
        }
    }
}

// Helper trait for converting to serializable error
impl AppError {
    /// Convert error to JSON string for Tauri command returns
    pub fn to_json(&self) -> String {
        serde_json::to_string(self).unwrap_or_else(|_| {
            format!("{{\"code\":\"INTERNAL_ERROR\",\"details\":{{\"reason\":\"{}\"}}}}", self)
        })
    }
}

// Make AppError work with Tauri's command system
impl From<AppError> for String {
    fn from(err: AppError) -> String {
        err.to_json()
    }
}

/// Scan progress event payload for Tauri event system
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanProgress {
    pub found: usize,
    pub scanned: usize,
    pub current_path: Option<String>,
    pub phase: ScanPhase,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ScanPhase {
    Starting,
    Scanning,
    Filtering,
    Shuffling,
    Complete,
}

/// Operation progress event for file operations
#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OperationProgress {
    pub operation_id: String,
    pub current: usize,
    pub total: usize,
    pub current_file: Option<String>,
    pub status: OperationStatus,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum OperationStatus {
    InProgress,
    Success,
    Failed,
}
