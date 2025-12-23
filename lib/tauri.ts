import { open } from "@tauri-apps/api/dialog";
import { invoke } from "@tauri-apps/api/tauri";

import { perfMeasure } from "./performance";

export interface TrackMetadata {
  filepath: string;
  artist?: string;
  title?: string;
  album?: string;
  genre?: string;
  key?: string;
  bpm?: string;
  duration: number;
  fileSize: number;
  fileType: string;
  hasArtwork: boolean;
  year?: number;
  bitrate?: number;
  sampleRate?: number;
}

export interface ScanResult {
  tracks: string[];
  ignored: number;
  alreadyLiked: number;
}

export interface HistoryEntry {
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
  filesMissing: number;
}

export interface SessionStats {
  total: number;
  liked: number;
  likedWithArtwork: number;
  likedWithoutArtwork: number;
  likedInPlace: number;
  likedInPlaceNoArt: number;
  disliked: number;
  skipped: number;
}

// Scan folder for audio files
export async function scanFolder(path: string, shuffle: boolean = false): Promise<ScanResult> {
  return perfMeasure("folder-scan", () => invoke("scan_folder", { path, shuffle }));
}

// Get track metadata
export async function getTrackMetadata(path: string): Promise<TrackMetadata> {
  return perfMeasure("track-metadata", () => invoke("get_track_metadata", { path }));
}

// Get artwork as base64
export async function getArtwork(path: string): Promise<string | null> {
  return perfMeasure("track-artwork", () => invoke("get_artwork", { path }));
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

// Batch operations for better performance
export async function batchMoveFiles(
  operations: Array<[string, string, boolean]> // [sourcePath, destPath, removeArtwork]
): Promise<Array<{ success: boolean; error?: string }>> {
  return invoke("batch_move_files", { operations });
}

export async function batchTrashFiles(
  filePaths: string[]
): Promise<Array<{ success: boolean; error?: string }>> {
  return invoke("batch_trash_files", { filePaths });
}

// Seed database from JSON history file
export async function seedDatabaseFromJson(): Promise<number> {
  return invoke("db_seed_from_json");
}
