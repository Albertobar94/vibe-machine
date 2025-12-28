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

// Session mode types
// "curate" = Review library, liked tracks stay in place (no file move)
// "dig" = Dig for gems, liked tracks move to destination folder
export type SessionMode = "curate" | "dig";

// History entry for tracking processed files (SQLite database)
export interface HistoryEntry {
  id?: number;
  pathHash: string;
  path: string;
  filename: string;
  folder: string;
  action: string;
  timestamp: number;
  fileExists: boolean;
}

// History statistics (SQLite database)
export interface HistoryStats {
  total: number;
  liked: number;
  disliked: number;
  skipped: number;
  edited: number;
  filesMissing: number;
}
