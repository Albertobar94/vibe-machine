import { open } from "@tauri-apps/api/dialog";
import { invoke } from "@tauri-apps/api/tauri";

import { perfMeasure } from "./performance";
import type { HistoryEntry, HistoryStats, ScanResult, TrackMetadata } from "./types";

// Re-export types for convenience (deprecated - import from @/lib/types instead)
export type { HistoryEntry, HistoryStats, ScanResult, TrackMetadata } from "./types";

// Scan folder for audio files
export async function scanFolder(path: string, shuffle: boolean = false): Promise<ScanResult> {
  return perfMeasure("folder-scan", () => invoke("scan_folder", { path, shuffle }));
}

// Get track metadata via IPC (fallback for cache miss)
export async function getTrackMetadata(path: string): Promise<TrackMetadata> {
  return perfMeasure("track-metadata", () => invoke("get_track_metadata", { path }));
}

// Fetch cached metadata via asset:// protocol (primary method)
// Returns null on cache miss (404) - caller should fall back to getTrackMetadata
export async function fetchCachedMetadata(
  trackId: string
): Promise<{ metadata: TrackMetadata; trackId: string } | null> {
  try {
    const response = await fetch(`asset://metadata/${trackId}`);
    if (response.status === 404) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return response.json();
  } catch (error) {
    console.error("Failed to fetch cached metadata:", error);
    return null;
  }
}

// Notify track changed (triggers prefetch in background)
export async function notifyTrackChanged(
  index: number,
  filepath: string,
  decision: string,
  totalTracks: number,
  allTracks: string[]
): Promise<void> {
  // Fire and forget - don't wait for response
  invoke("notify_track_changed", {
    index,
    filepath,
    decision,
    totalTracks,
    allTracks,
  }).catch((err) => console.error("Failed to notify track changed:", err));
}

// Clear Rust cache (called when starting new session)
export async function clearCache(): Promise<void> {
  return invoke("clear_cache");
}

// Prefetch multiple tracks into cache (non-blocking)
export async function prefetchTracks(
  startIndex: number,
  count: number,
  allTracks: string[]
): Promise<number> {
  return invoke("prefetch_tracks", { startIndex, count, allTracks });
}

// Move file to destination
export async function moveFile(
  sourcePath: string,
  destinationPath: string,
  removeArtwork: boolean = false
): Promise<boolean> {
  return perfMeasure("file-move", () =>
    invoke("move_file", { sourcePath, destinationPath, removeArtwork })
  );
}

// Move file to trash
export async function moveToTrash(sourcePath: string, trashPath: string): Promise<boolean> {
  return perfMeasure("file-trash", () => invoke("move_to_trash", { sourcePath, trashPath }));
}

// Mark track as liked in history
export async function markLiked(path: string, action: string): Promise<void> {
  return invoke("mark_liked", { path, action });
}

// Check if track is already liked
export async function isLiked(path: string): Promise<boolean> {
  return invoke("is_liked", { path });
}

// Select folder with native dialog (using frontend API)
export async function selectFolder(title: string, defaultPath?: string): Promise<string | null> {
  const selected = await open({
    directory: true,
    multiple: false,
    title: title,
    defaultPath: defaultPath,
  });

  if (Array.isArray(selected)) {
    return selected[0] || null;
  }

  return selected;
}

// Remove artwork from file
export async function removeArtwork(path: string): Promise<boolean> {
  return invoke("remove_artwork", { path });
}

// Get history entries
export async function getHistory(folder?: string): Promise<HistoryEntry[]> {
  return invoke("get_history", { folder: folder || null });
}

// Get history statistics
export async function getHistoryStats(folder?: string): Promise<HistoryStats> {
  return invoke("get_history_stats", { folder: folder || null });
}

// Clear history
export async function clearHistory(folder?: string): Promise<number> {
  return invoke("clear_history", { folder: folder || null });
}

// Remove single entry from history
export async function removeFromHistory(path: string): Promise<boolean> {
  return invoke("remove_from_history", { path });
}

/**
 * Seed SQLite database from legacy JSON history file
 * @future Migration utility - Remove after all users have migrated to SQLite
 */
export async function seedDatabaseFromJson(): Promise<number> {
  return invoke("db_seed_from_json");
}
