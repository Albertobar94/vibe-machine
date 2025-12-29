import { open } from "@tauri-apps/api/dialog";
import { invoke } from "@tauri-apps/api/tauri";

import { logger } from "./logger";
import { perfMeasure } from "./performance";
import type { HistoryEntry, HistoryStats, ScanResult, TrackMetadata } from "./types";

// Lazy-loaded Sentry module (avoids worker thread crashes from require-in-the-middle)
let SentryModule: typeof import("@sentry/nextjs") | null = null;

/**
 * Get Sentry module lazily (only in production)
 * Returns null in development to avoid worker thread crashes
 */
async function getSentry(): Promise<typeof import("@sentry/nextjs") | null> {
  if (process.env.NODE_ENV !== "production") return null;
  if (!SentryModule) {
    SentryModule = await import("@sentry/nextjs");
  }
  return SentryModule;
}

// IPC call counter for unique IDs
let ipcCallCounter = 0;

/**
 * Wrap an IPC call with timing and logging + optional Sentry tracing
 */
async function loggedInvoke<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  const callId = ++ipcCallCounter;
  const timer = logger.startTimer("ipc", `${command}`);

  logger.debug("ipc", `[${callId}] -> ${command}`, args);

  try {
    const result = await invoke<T>(command, args);
    const duration = timer.end({ callId, command });
    logger.debug("ipc", `[${callId}] <- ${command}`, { duration: `${duration.toFixed(1)}ms` });
    return result;
  } catch (error) {
    const duration = timer.end({ callId, command, error: true });
    logger.error("ipc", `[${callId}] <- ${command} FAILED`, {
      duration: `${duration.toFixed(1)}ms`,
      error: String(error),
    });
    // Capture exception in Sentry (production only)
    getSentry().then((Sentry) => {
      Sentry?.captureException(error, { extra: { command, args } });
    });
    throw error;
  }
}

// Re-export types for convenience (deprecated - import from @/lib/types instead)
export type { HistoryEntry, HistoryStats, ScanResult, TrackMetadata } from "./types";

// Scan folder for audio files
export async function scanFolder(path: string, shuffle: boolean = false): Promise<ScanResult> {
  logger.info("session", "scanFolder called", { path });
  return perfMeasure("folder-scan", () => loggedInvoke("scan_folder", { path, shuffle }));
}

// Get track metadata via IPC (fallback for cache miss)
export async function getTrackMetadata(path: string): Promise<TrackMetadata> {
  const filename = path.split("/").pop();
  logger.debug("track", "getTrackMetadata IPC fallback", { filename });
  return perfMeasure("track-metadata", () => loggedInvoke("get_track_metadata", { path }));
}

// Fetch cached metadata via asset:// protocol (primary method)
// Returns null on cache miss (404) - caller should fall back to getTrackMetadata
export async function fetchCachedMetadata(
  trackId: string
): Promise<{ metadata: TrackMetadata; trackId: string } | null> {
  const timer = logger.startTimer("cache", "fetchCachedMetadata");
  const shortId = trackId.substring(0, 8);

  try {
    const response = await fetch(`asset://metadata/${trackId}`);

    if (response.status === 404) {
      timer.end({ shortId, hit: false });
      logger.debug("cache", `MISS: ${shortId}`);
      return null;
    }
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    timer.end({ shortId, hit: true });
    logger.debug("cache", `HIT: ${shortId}`);
    return result;
  } catch (error) {
    timer.end({ shortId, error: true });
    logger.error("cache", `ERROR: ${shortId}`, { error: String(error) });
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
  logger.info("decision", `notifyTrackChanged: track ${index + 1} -> ${decision}`);
  // Fire and forget - don't wait for response
  invoke("notify_track_changed", {
    index,
    filepath,
    decision,
    totalTracks,
    allTracks,
  }).catch((err) =>
    logger.error("decision", "Failed to notify track changed", { error: String(err) })
  );
}

// Clear Rust cache (called when starting new session)
export async function clearCache(): Promise<void> {
  logger.info("session", "clearCache called");
  return loggedInvoke("clear_cache");
}

// Ensure track is FULLY cached (metadata + artwork + audio)
// Called as safety net when cache miss occurs (should be rare)
export async function ensureTrackCached(filepath: string): Promise<void> {
  logger.debug("cache", "ensureTrackCached called (safety net)", {
    filepath: filepath.split("/").pop(),
  });
  return loggedInvoke("ensure_track_cached", { filepath });
}

// Prefetch multiple tracks into cache (non-blocking)
export async function prefetchTracks(
  startIndex: number,
  count: number,
  allTracks: string[]
): Promise<number> {
  logger.info(
    "prefetch",
    `prefetchTracks: ${startIndex + 1} to ${startIndex + count} (${count} tracks)`
  );
  return loggedInvoke("prefetch_tracks", { startIndex, count, allTracks });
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

// Mark track as processed with decision in history (SQLite database)
export async function markDecision(path: string, action: string): Promise<void> {
  return invoke("db_mark_liked", { path, action });
}

// Check if track has been processed (SQLite database)
export async function isProcessed(path: string): Promise<boolean> {
  return invoke("db_is_liked", { path });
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

// Set track genre (writes to audio file)
export async function setTrackGenre(path: string, genre: string): Promise<boolean> {
  return loggedInvoke("set_track_genre", { path, genre });
}

// Get history entries (SQLite database)
export async function getHistory(
  folder?: string,
  limit?: number,
  offset?: number
): Promise<HistoryEntry[]> {
  return invoke("db_get_history", {
    folder: folder || null,
    limit: limit || null,
    offset: offset || null,
  });
}

// Get history statistics (SQLite database)
export async function getHistoryStats(folder?: string): Promise<HistoryStats> {
  return invoke("db_get_history_stats", { folder: folder || null });
}

// Clear history (SQLite database)
export async function clearHistory(folder?: string): Promise<number> {
  return invoke("db_clear_history", { folder: folder || null });
}

// Remove a specific entry from history (SQLite database)
export async function removeFromHistory(path: string): Promise<boolean> {
  return invoke("db_remove_from_history", { path });
}
