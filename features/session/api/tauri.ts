import { invoke } from "@tauri-apps/api/tauri";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import type { ScanResult, ScanProgress } from "../types";

/**
 * Scan a folder for audio files with progress events
 */
export async function scanFolder(
  path: string,
  shuffle: boolean = false
): Promise<ScanResult> {
  const result = await invoke<{
    tracks: string[];
    ignored: number;
    already_liked: number;
  }>("scan_folder", { path, shuffle });

  return {
    tracks: result.tracks,
    ignored: result.ignored,
    alreadyLiked: result.already_liked,
  };
}

/**
 * Listen to scan progress events
 */
export async function onScanProgress(
  callback: (progress: ScanProgress) => void
): Promise<UnlistenFn> {
  return listen<ScanProgress>("scan_progress", (event) => {
    callback(event.payload);
  });
}

/**
 * Select a folder using the native dialog
 */
export async function selectFolder(
  title?: string,
  defaultPath?: string
): Promise<string | null> {
  // Use Tauri dialog API directly
  const { open } = await import("@tauri-apps/api/dialog");
  const selected = await open({
    directory: true,
    multiple: false,
    title: title || "Select Folder",
    defaultPath,
  });
  return selected as string | null;
}

// ============================================
// SQLite-based History API (new, preferred)
// ============================================

export interface HistoryEntry {
  id: number | null;
  pathHash: string;
  path: string;
  filename: string;
  folder: string;
  action: string;
  timestamp: number;
  fileExists: boolean;
}

export interface HistoryStats {
  total: number;
  liked: number;
  disliked: number;
  skipped: number;
  edited: number;
  filesMissing: number;
}

/**
 * Mark a track as processed with the given action (SQLite)
 */
export async function markLiked(path: string, action: string): Promise<void> {
  await invoke("db_mark_liked", { path, action });
}

/**
 * Check if a track has been processed (SQLite)
 */
export async function isLiked(path: string): Promise<boolean> {
  return invoke<boolean>("db_is_liked", { path });
}

/**
 * Get history entries (SQLite)
 */
export async function getHistory(
  folder?: string,
  limit?: number,
  offset?: number
): Promise<HistoryEntry[]> {
  return invoke<HistoryEntry[]>("db_get_history", { folder, limit, offset });
}

/**
 * Get history statistics (SQLite)
 */
export async function getHistoryStats(folder?: string): Promise<HistoryStats> {
  return invoke<HistoryStats>("db_get_history_stats", { folder });
}

/**
 * Clear history entries (SQLite)
 */
export async function clearHistory(folder?: string): Promise<number> {
  return invoke<number>("db_clear_history", { folder });
}

/**
 * Remove a specific entry from history (SQLite)
 */
export async function removeFromHistory(path: string): Promise<boolean> {
  return invoke<boolean>("db_remove_from_history", { path });
}
