import { invoke } from "@tauri-apps/api/tauri";

import type { TrackMetadata } from "../types";

interface RawTrackMetadata {
  title: string | null;
  artist: string | null;
  album: string | null;
  genre: string | null;
  year: number | null;
  bpm: number | null;
  key: string | null;
  duration: number;
  bitrate: number | null;
  sample_rate: number | null;
  has_artwork: boolean;
  file_path: string;
  file_name: string | null;
  file_size: number;
}

/**
 * Get metadata for a track
 */
export async function getTrackMetadata(path: string): Promise<TrackMetadata> {
  const raw = await invoke<RawTrackMetadata>("get_track_metadata", { path });

  return {
    title: raw.title ?? undefined,
    artist: raw.artist ?? undefined,
    album: raw.album ?? undefined,
    genre: raw.genre ?? undefined,
    bpm: raw.bpm?.toString(),
    key: raw.key ?? undefined,
    duration: raw.duration,
    hasArtwork: raw.has_artwork,
    filepath: raw.file_path,
    fileSize: raw.file_size,
    fileType: raw.file_name?.split(".").pop() || "unknown",
  };
}

/**
 * Get artwork for a track as base64
 */
export async function getArtwork(path: string): Promise<string | null> {
  return invoke<string | null>("get_artwork", { path });
}

/**
 * Check if a track has been liked before
 */
export async function isLiked(path: string): Promise<boolean> {
  return invoke<boolean>("is_liked", { path });
}

/**
 * Mark a track as liked
 */
export async function markLiked(path: string): Promise<void> {
  await invoke("mark_liked", { path });
}
