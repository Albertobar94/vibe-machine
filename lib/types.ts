// Track metadata returned from Rust backend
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

// Result from scanning a folder for audio files
export interface ScanResult {
  tracks: string[];
  trackIds: string[];
  ignored: number;
  alreadyLiked: number;
}

// Session statistics tracking user decisions
export interface SessionStats {
  total: number;
  liked: number;
  likedWithArtwork: number;
  likedWithoutArtwork: number;
  likedInPlace: number;
  likedInPlaceNoArt: number;
  disliked: number;
  skipped: number;
  edited: number;
}

// User decision types for track review
export type Decision = "like" | "edit" | "dislike" | "skip" | "quit";

// History entry for tracking processed files (legacy JSON version)
/** @deprecated Use SQLite version from features/session/api/tauri.ts */
export interface HistoryEntry {
  path: string;
  filename: string;
  folder: string;
  action: string;
  timestamp: number;
  fileExists: boolean;
}

// History statistics (legacy JSON version)
/** @deprecated Use SQLite version from features/session/api/tauri.ts */
export interface HistoryStats {
  total: number;
  liked: number;
  disliked: number;
  skipped: number;
  filesMissing: number;
}
