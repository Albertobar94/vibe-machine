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
}

export interface ScanResult {
  tracks: string[];
  ignored: number;
  alreadyLiked: number;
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

export type Decision = 
  | "like_with_artwork" 
  | "like_without_artwork" 
  | "keep_in_place" 
  | "keep_in_place_no_art" 
  | "dislike" 
  | "skip" 
  | "quit";


