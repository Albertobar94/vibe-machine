// Session feature types

export interface ScanResult {
  tracks: string[];
  ignored: number;
  alreadyLiked: number;
}

// Scan progress phases - matches Rust ScanPhase enum
export type ScanPhase =
  | "starting"
  | "scanning"
  | "filtering"
  | "shuffling"
  | "complete";

// Scan progress event payload - matches Rust ScanProgress struct
export interface ScanProgress {
  found: number;
  scanned: number;
  currentPath: string | null;
  phase: ScanPhase;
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
  edited: number;
}

export const INITIAL_SESSION_STATS: SessionStats = {
  total: 0,
  liked: 0,
  likedWithArtwork: 0,
  likedWithoutArtwork: 0,
  likedInPlace: 0,
  likedInPlaceNoArt: 0,
  disliked: 0,
  skipped: 0,
  edited: 0,
};

export interface FolderHistory {
  source: string[];
  destination: string[];
  edit: string[];
}
