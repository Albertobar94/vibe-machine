// Session feature types

// Re-export shared types from lib/types
export type { ScanResult, SessionStats } from "@/lib/types";

// @future Scan progress types for real-time scan events (not yet implemented in Rust)
// export type ScanPhase = "starting" | "scanning" | "filtering" | "shuffling" | "complete";
// export interface ScanProgress {
//   found: number;
//   scanned: number;
//   currentPath: string | null;
//   phase: ScanPhase;
// }

export const INITIAL_SESSION_STATS: import("@/lib/types").SessionStats = {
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
