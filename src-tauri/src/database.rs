use crate::errors::AppError;
use crate::utils::{get_file_hash, get_filename_from_path, get_folder_from_path};
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tracing::{error, info, warn};

/// History entry stored in SQLite database
#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct HistoryEntry {
    pub id: Option<i64>,
    pub path_hash: String,
    pub path: String,
    pub filename: String,
    pub folder: String,
    pub action: String,
    pub timestamp: i64,
    pub file_exists: bool,
}

/// Statistics for history entries
#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct HistoryStats {
    pub total: usize,
    pub liked: usize,
    pub disliked: usize,
    pub skipped: usize,
    pub edited: usize,
    pub files_missing: usize,
}

lazy_static::lazy_static! {
    static ref DB_CONNECTION: Mutex<Option<Connection>> = Mutex::new(None);
    static ref DB_PATH: PathBuf = {
        let mut path = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
        path.push(".vibe_machine");
        fs::create_dir_all(&path).ok();
        path.push("history.db");
        path
    };
}

/// Initialize the database connection and create tables
pub fn init_database() -> Result<(), AppError> {
    let mut db_guard = DB_CONNECTION.lock().map_err(|e| {
        error!(target: "database", error = ?e, "Failed to acquire database lock");
        AppError::DbConnectionFailed {
            reason: "Failed to acquire database lock".to_string(),
        }
    })?;

    if db_guard.is_some() {
        info!(target: "database", "Database already initialized");
        return Ok(()); // Already initialized
    }

    info!(target: "database", db_path = %DB_PATH.to_string_lossy(), "Opening database connection");

    let conn = Connection::open(DB_PATH.as_path()).map_err(|e| {
        error!(target: "database", error = %e, db_path = %DB_PATH.to_string_lossy(), "Failed to open database connection");
        AppError::DbConnectionFailed {
            reason: e.to_string(),
        }
    })?;

    info!(target: "database", "Database connection opened successfully");

    // Create tables if they don't exist
    conn.execute(
        "CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            path_hash TEXT UNIQUE NOT NULL,
            path TEXT NOT NULL,
            filename TEXT NOT NULL,
            folder TEXT NOT NULL,
            action TEXT NOT NULL,
            timestamp INTEGER NOT NULL,
            created_at INTEGER DEFAULT (strftime('%s', 'now'))
        )",
        [],
    )
    .map_err(|e| {
        error!(target: "database", error = %e, "Failed to create history table");
        AppError::DbMigrationFailed {
            reason: e.to_string(),
        }
    })?;

    // Create indices for faster queries
    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_history_folder ON history(folder)",
        [],
    )
    .map_err(|e| {
        error!(target: "database", error = %e, "Failed to create folder index");
        AppError::DbMigrationFailed {
            reason: e.to_string(),
        }
    })?;

    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_history_action ON history(action)",
        [],
    )
    .map_err(|e| {
        error!(target: "database", error = %e, "Failed to create action index");
        AppError::DbMigrationFailed {
            reason: e.to_string(),
        }
    })?;

    conn.execute(
        "CREATE INDEX IF NOT EXISTS idx_history_timestamp ON history(timestamp DESC)",
        [],
    )
    .map_err(|e| {
        error!(target: "database", error = %e, "Failed to create timestamp index");
        AppError::DbMigrationFailed {
            reason: e.to_string(),
        }
    })?;

    // Try to migrate from JSON if it exists BEFORE storing the connection
    // This avoids deadlock since we're using the connection directly without re-acquiring the lock
    let migrate_result = migrate_from_json_with_conn(&conn);
    if let Err(e) = &migrate_result {
        warn!(target: "database", error = ?e, "JSON migration failed");
    } else {
        info!(target: "database", "JSON migration completed successfully");
    }
    migrate_result?;

    // Store the connection in the mutex after migration completes
    *db_guard = Some(conn);
    info!(target: "database", "Database initialized successfully");

    Ok(())
}

/// Migrate existing JSON history to SQLite (internal version that takes a connection directly)
/// This avoids deadlock when called from init_database() which already holds the lock
fn migrate_from_json_with_conn(conn: &Connection) -> Result<(), AppError> {
    let json_path = {
        let mut path = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
        path.push(".vibe_machine");
        path.push("liked_history.json");
        path
    };

    if !json_path.exists() {
        return Ok(()); // No JSON to migrate
    }

    let contents = fs::read_to_string(&json_path).map_err(|e| AppError::HistoryReadFailed {
        reason: e.to_string(),
    })?;

    // Try to parse the old format
    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct OldEntry {
        path: String,
        filename: String,
        folder: String,
        action: String,
        timestamp: u64,
        #[serde(default)]
        #[allow(dead_code)]
        file_exists: bool,
    }

    let old_history: std::collections::HashMap<String, OldEntry> =
        serde_json::from_str(&contents).unwrap_or_default();

    if old_history.is_empty() {
        return Ok(());
    }

    // Begin transaction for faster inserts
    conn.execute("BEGIN TRANSACTION", []).ok();

    for (hash, entry) in old_history {
        conn.execute(
            "INSERT OR IGNORE INTO history (path_hash, path, filename, folder, action, timestamp)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                hash,
                entry.path,
                entry.filename,
                entry.folder,
                entry.action,
                entry.timestamp as i64,
            ],
        )
        .ok();
    }

    conn.execute("COMMIT", []).ok();

    // Rename old JSON file as backup
    let backup_path = json_path.with_extension("json.backup");
    fs::rename(&json_path, &backup_path).ok();

    Ok(())
}

/// Migrate existing JSON history to SQLite (public for manual triggering)
#[allow(dead_code)]
pub fn migrate_from_json() -> Result<(), AppError> {
    let db_guard = DB_CONNECTION
        .lock()
        .map_err(|_| AppError::DbConnectionFailed {
            reason: "Failed to acquire database lock".to_string(),
        })?;

    let conn = db_guard
        .as_ref()
        .ok_or_else(|| AppError::DbConnectionFailed {
            reason: "Database not initialized".to_string(),
        })?;

    migrate_from_json_with_conn(conn)
}

/// Mark a track as processed with the given action
#[tauri::command]
pub fn db_mark_liked(path: String, action: String) -> Result<(), String> {
    let path_hash = get_file_hash(&path);
    if path_hash.is_empty() {
        error!(target: "database", path = %path, "Failed to generate hash for path");
        return Err(AppError::HashFailed { path: path.clone() }.into());
    }

    let filename = get_filename_from_path(&path);
    let folder = get_folder_from_path(&path);
    let timestamp = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs() as i64;

    let db_guard = DB_CONNECTION.lock().map_err(|e| {
        error!(target: "database", error = ?e, "Failed to acquire database lock in db_mark_liked");
        AppError::DbConnectionFailed {
            reason: "Failed to acquire database lock".to_string(),
        }
    })?;

    let conn = db_guard.as_ref().ok_or_else(|| {
        error!(target: "database", "Database not initialized when db_mark_liked called");
        AppError::DbConnectionFailed {
            reason: "Database not initialized".to_string(),
        }
    })?;

    conn.execute(
        "INSERT OR REPLACE INTO history (path_hash, path, filename, folder, action, timestamp)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![path_hash, path, filename, folder, action, timestamp],
    )
    .map_err(|e| {
        error!(target: "database", error = %e, operation = "insert", "Database query failed in db_mark_liked");
        AppError::DbQueryFailed {
            operation: "insert".to_string(),
            reason: e.to_string(),
        }
    })?;

    Ok(())
}

/// Check if a track has been processed
#[tauri::command]
pub fn db_is_liked(path: String) -> Result<bool, String> {
    let path_hash = get_file_hash(&path);
    if path_hash.is_empty() {
        return Ok(false);
    }

    let db_guard = DB_CONNECTION.lock().map_err(|e| {
        error!(target: "database", error = ?e, "Failed to acquire database lock in db_is_liked");
        AppError::DbConnectionFailed {
            reason: "Failed to acquire database lock".to_string(),
        }
    })?;

    let conn = db_guard.as_ref().ok_or_else(|| {
        warn!(target: "database", "Database not initialized when db_is_liked called");
        AppError::DbConnectionFailed {
            reason: "Database not initialized".to_string(),
        }
    })?;

    let count: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM history WHERE path_hash = ?1",
            params![path_hash],
            |row| row.get(0),
        )
        .map_err(|e| {
            error!(target: "database", error = %e, operation = "select", "Database query failed in db_is_liked");
            AppError::DbQueryFailed {
                operation: "select".to_string(),
                reason: e.to_string(),
            }
        })?;

    Ok(count > 0)
}

/// Get history entries with an existing connection (internal helper to avoid deadlock)
/// This avoids deadlock when called from functions that already hold the lock
fn get_history_with_conn(
    conn: &Connection,
    folder: Option<String>,
    limit: Option<i64>,
    offset: Option<i64>,
) -> Result<Vec<HistoryEntry>, AppError> {
    let limit = limit.unwrap_or(1000);
    let offset = offset.unwrap_or(0);

    let entries: Vec<HistoryEntry> = if let Some(folder_path) = folder {
        let mut stmt = conn
            .prepare(
                "SELECT id, path_hash, path, filename, folder, action, timestamp
             FROM history
             WHERE folder LIKE ?1
             ORDER BY timestamp DESC
             LIMIT ?2 OFFSET ?3",
            )
            .map_err(|e| {
                error!(target: "database", error = %e, operation = "prepare", "Database prepare failed in get_history_with_conn");
                AppError::DbQueryFailed {
                    operation: "prepare".to_string(),
                    reason: e.to_string(),
                }
            })?;

        let folder_pattern = format!("{}%", folder_path);
        let rows = stmt
            .query_map(params![folder_pattern, limit, offset], |row| {
                let path: String = row.get(2)?;
                Ok(HistoryEntry {
                    id: row.get(0)?,
                    path_hash: row.get(1)?,
                    path: path.clone(),
                    filename: row.get(3)?,
                    folder: row.get(4)?,
                    action: row.get(5)?,
                    timestamp: row.get(6)?,
                    file_exists: Path::new(&path).exists(),
                })
            })
            .map_err(|e| {
                error!(target: "database", error = %e, operation = "query", "Database query failed in get_history_with_conn");
                AppError::DbQueryFailed {
                    operation: "query".to_string(),
                    reason: e.to_string(),
                }
            })?;
        rows.filter_map(|r| r.ok()).collect()
    } else {
        let mut stmt = conn
            .prepare(
                "SELECT id, path_hash, path, filename, folder, action, timestamp
             FROM history
             ORDER BY timestamp DESC
             LIMIT ?1 OFFSET ?2",
            )
            .map_err(|e| {
                error!(target: "database", error = %e, operation = "prepare", "Database prepare failed in get_history_with_conn");
                AppError::DbQueryFailed {
                    operation: "prepare".to_string(),
                    reason: e.to_string(),
                }
            })?;

        let rows = stmt
            .query_map(params![limit, offset], |row| {
                let path: String = row.get(2)?;
                Ok(HistoryEntry {
                    id: row.get(0)?,
                    path_hash: row.get(1)?,
                    path: path.clone(),
                    filename: row.get(3)?,
                    folder: row.get(4)?,
                    action: row.get(5)?,
                    timestamp: row.get(6)?,
                    file_exists: Path::new(&path).exists(),
                })
            })
            .map_err(|e| {
                error!(target: "database", error = %e, operation = "query", "Database query failed in get_history_with_conn");
                AppError::DbQueryFailed {
                    operation: "query".to_string(),
                    reason: e.to_string(),
                }
            })?;
        rows.filter_map(|r| r.ok()).collect()
    };

    Ok(entries)
}

/// Get history entries, optionally filtered by folder
#[tauri::command]
pub fn db_get_history(
    folder: Option<String>,
    limit: Option<i64>,
    offset: Option<i64>,
) -> Result<Vec<HistoryEntry>, String> {
    let db_guard = DB_CONNECTION.lock().map_err(|e| {
        error!(target: "database", error = ?e, "Failed to acquire database lock in db_get_history");
        AppError::DbConnectionFailed {
            reason: "Failed to acquire database lock".to_string(),
        }
    })?;

    let conn = db_guard.as_ref().ok_or_else(|| {
        warn!(target: "database", "Database not initialized when db_get_history called");
        AppError::DbConnectionFailed {
            reason: "Database not initialized".to_string(),
        }
    })?;

    get_history_with_conn(conn, folder, limit, offset).map_err(|e| e.to_string())
}

/// Get statistics for history entries
#[tauri::command]
pub fn db_get_history_stats(folder: Option<String>) -> Result<HistoryStats, String> {
    let db_guard = DB_CONNECTION
        .lock()
        .map_err(|_| AppError::DbConnectionFailed {
            reason: "Failed to acquire database lock".to_string(),
        })?;

    let conn = db_guard
        .as_ref()
        .ok_or_else(|| AppError::DbConnectionFailed {
            reason: "Database not initialized".to_string(),
        })?;

    let (total, liked, disliked, skipped, edited): (i64, i64, i64, i64, i64) = if let Some(
        ref folder_path,
    ) = folder
    {
        let folder_pattern = format!("{}%", folder_path);
        conn.query_row(
            "SELECT
                COUNT(*) as total,
                SUM(CASE WHEN action LIKE 'like%' OR action LIKE 'keep%' THEN 1 ELSE 0 END) as liked,
                SUM(CASE WHEN action = 'dislike' THEN 1 ELSE 0 END) as disliked,
                SUM(CASE WHEN action = 'skip' THEN 1 ELSE 0 END) as skipped,
                SUM(CASE WHEN action = 'edit' THEN 1 ELSE 0 END) as edited
             FROM history
             WHERE folder LIKE ?1",
            params![folder_pattern],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?, row.get(4)?)),
        ).map_err(|e| AppError::DbQueryFailed {
            operation: "stats query".to_string(),
            reason: e.to_string(),
        })?
    } else {
        conn.query_row(
            "SELECT
                COUNT(*) as total,
                SUM(CASE WHEN action LIKE 'like%' OR action LIKE 'keep%' THEN 1 ELSE 0 END) as liked,
                SUM(CASE WHEN action = 'dislike' THEN 1 ELSE 0 END) as disliked,
                SUM(CASE WHEN action = 'skip' THEN 1 ELSE 0 END) as skipped,
                SUM(CASE WHEN action = 'edit' THEN 1 ELSE 0 END) as edited
             FROM history",
            [],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?, row.get(4)?)),
        ).map_err(|e| AppError::DbQueryFailed {
            operation: "stats query".to_string(),
            reason: e.to_string(),
        })?
    };

    // Count missing files (this is slower, done separately)
    // Limit to 500 entries for performance - sample-based approach
    // Use internal helper to avoid deadlock (we already hold the lock)
    // Sample first 500 entries to estimate missing files (much faster)
    let sample_entries = get_history_with_conn(conn, folder.clone(), Some(500), Some(0))
        .map_err(|e| e.to_string())?;
    // Estimate missing files based on sample (extrapolate if sample is smaller than total)
    let sample_missing = sample_entries.iter().filter(|e| !e.file_exists).count();
    let files_missing = if total > 500 && !sample_entries.is_empty() {
        // Extrapolate: (sample_missing / sample_size) * total
        ((sample_missing as f64 / sample_entries.len() as f64) * total as f64) as usize
    } else {
        sample_missing
    };

    Ok(HistoryStats {
        total: total as usize,
        liked: liked as usize,
        disliked: disliked as usize,
        skipped: skipped as usize,
        edited: edited as usize,
        files_missing,
    })
}

/// Clear history entries
#[tauri::command]
pub fn db_clear_history(folder: Option<String>) -> Result<usize, String> {
    let db_guard = DB_CONNECTION
        .lock()
        .map_err(|_| AppError::DbConnectionFailed {
            reason: "Failed to acquire database lock".to_string(),
        })?;

    let conn = db_guard
        .as_ref()
        .ok_or_else(|| AppError::DbConnectionFailed {
            reason: "Database not initialized".to_string(),
        })?;

    let removed = if let Some(folder_path) = folder {
        let folder_pattern = format!("{}%", folder_path);
        conn.execute(
            "DELETE FROM history WHERE folder LIKE ?1",
            params![folder_pattern],
        )
        .map_err(|e| AppError::DbQueryFailed {
            operation: "delete".to_string(),
            reason: e.to_string(),
        })?
    } else {
        conn.execute("DELETE FROM history", [])
            .map_err(|e| AppError::DbQueryFailed {
                operation: "delete".to_string(),
                reason: e.to_string(),
            })?
    };

    Ok(removed)
}

/// Remove a specific entry from history
#[tauri::command]
pub fn db_remove_from_history(path: String) -> Result<bool, String> {
    let path_hash = get_file_hash(&path);

    let db_guard = DB_CONNECTION
        .lock()
        .map_err(|_| AppError::DbConnectionFailed {
            reason: "Failed to acquire database lock".to_string(),
        })?;

    let conn = db_guard
        .as_ref()
        .ok_or_else(|| AppError::DbConnectionFailed {
            reason: "Database not initialized".to_string(),
        })?;

    let removed = conn
        .execute(
            "DELETE FROM history WHERE path_hash = ?1",
            params![path_hash],
        )
        .map_err(|e| AppError::DbQueryFailed {
            operation: "delete".to_string(),
            reason: e.to_string(),
        })?;

    Ok(removed > 0)
}

/// Manually trigger JSON to SQLite migration
#[tauri::command]
pub fn db_seed_from_json() -> Result<usize, String> {
    // Ensure database is initialized first
    if let Err(e) = init_database() {
        return Err(format!("Failed to initialize database: {}", e));
    }

    let json_path = {
        let mut path = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
        path.push(".vibe_machine");
        path.push("liked_history.json");
        path
    };

    // Also check for backup file
    let backup_path = json_path.with_extension("json.backup");
    let source_path = if json_path.exists() {
        json_path
    } else if backup_path.exists() {
        backup_path
    } else {
        return Err("No JSON history file found to migrate".to_string());
    };

    let contents =
        fs::read_to_string(&source_path).map_err(|e| format!("Failed to read JSON file: {}", e))?;

    #[derive(Deserialize)]
    #[serde(rename_all = "camelCase")]
    struct OldEntry {
        path: String,
        filename: String,
        folder: String,
        action: String,
        timestamp: u64,
        #[serde(default)]
        #[allow(dead_code)]
        file_exists: bool,
    }

    let old_history: std::collections::HashMap<String, OldEntry> =
        serde_json::from_str(&contents).map_err(|e| format!("Failed to parse JSON: {}", e))?;

    if old_history.is_empty() {
        return Ok(0);
    }

    let db_guard = DB_CONNECTION
        .lock()
        .map_err(|_| "Failed to acquire database lock".to_string())?;

    let conn = db_guard
        .as_ref()
        .ok_or_else(|| "Database not initialized".to_string())?;

    // Begin transaction for faster inserts
    conn.execute("BEGIN TRANSACTION", []).ok();

    let mut count = 0;
    for (hash, entry) in &old_history {
        if conn.execute(
            "INSERT OR IGNORE INTO history (path_hash, path, filename, folder, action, timestamp)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                hash,
                entry.path,
                entry.filename,
                entry.folder,
                entry.action,
                entry.timestamp as i64,
            ],
        ).is_ok() {
            count += 1;
        }
    }

    conn.execute("COMMIT", []).ok();

    Ok(count)
}

/// Get set of processed file paths (for scan filtering) - O(1) lookups
pub fn get_processed_paths() -> std::collections::HashSet<String> {
    // Use try_lock to avoid blocking if database is still initializing
    // If lock is held, return empty set (safe - just means we won't filter already-processed files)
    let db_guard = match DB_CONNECTION.try_lock() {
        Ok(guard) => guard,
        Err(_) => {
            // Database is still initializing - return empty set (safe fallback)
            return std::collections::HashSet::new();
        }
    };

    let conn = match db_guard.as_ref() {
        Some(c) => c,
        None => return std::collections::HashSet::new(),
    };

    let mut stmt = match conn.prepare("SELECT path FROM history") {
        Ok(s) => s,
        Err(_) => return std::collections::HashSet::new(),
    };

    stmt.query_map([], |row| row.get(0))
        .ok()
        .map(|iter| iter.filter_map(|r| r.ok()).collect())
        .unwrap_or_default()
}
