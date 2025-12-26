"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { clearCache, fetchCachedMetadata, getTrackMetadata, scanFolder } from "@/lib/tauri";
import type { TrackMetadata } from "@/lib/types";

import type { TrackContextValue } from "./types";

const TrackContext = createContext<TrackContextValue | undefined>(undefined);

interface TrackControllerProps {
  sourcePath: string;
  children: React.ReactNode;
  onScanComplete?: (tracks: string[], alreadyProcessed: number) => void;
  onScanError?: (error: string) => void;
}

export function TrackController({
  sourcePath,
  children,
  onScanComplete,
  onScanError,
}: TrackControllerProps) {
  const [tracks, setTracks] = useState<string[]>([]);
  const [trackIds, setTrackIds] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentMetadata, setCurrentMetadata] = useState<TrackMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alreadyProcessed, setAlreadyProcessed] = useState(0);

  // Scan folder on mount - clear cache first for fresh session
  useEffect(() => {
    const scan = async () => {
      setLoading(true);
      setError(null);

      try {
        // Clear Rust cache for fresh session
        await clearCache();

        // Scan folder for tracks
        const result = await scanFolder(sourcePath);
        setAlreadyProcessed(result.alreadyLiked);

        if (result.tracks.length === 0 && result.alreadyLiked === 0) {
          const errorMsg = "No audio files found";
          setError(errorMsg);
          onScanError?.(errorMsg);
        } else if (result.tracks.length === 0 && result.alreadyLiked > 0) {
          setError("all_processed");
        }

        setTracks(result.tracks);
        setTrackIds(result.trackIds);
        onScanComplete?.(result.tracks, result.alreadyLiked);
      } catch (err) {
        const errorMsg = "Failed to scan folder";
        setError(errorMsg);
        onScanError?.(errorMsg);
        console.error(err);
      }

      setLoading(false);
    };
    scan();
  }, [sourcePath, onScanComplete, onScanError]);

  // Load metadata when track changes - try cache first, fall back to IPC
  useEffect(() => {
    const loadTrack = async () => {
      if (tracks.length === 0 || currentIndex >= tracks.length) return;
      if (trackIds.length === 0) return;

      const trackId = trackIds[currentIndex];
      const filepath = tracks[currentIndex];

      try {
        // Try asset:// protocol first (cache hit)
        const cached = await fetchCachedMetadata(trackId);
        if (cached) {
          setCurrentMetadata(cached.metadata);
          return;
        }

        // Cache miss - fall back to IPC immediately
        console.log("Cache miss for track, falling back to IPC:", filepath);
        const metadata = await getTrackMetadata(filepath);
        setCurrentMetadata(metadata);
      } catch (err) {
        console.error("Failed to load metadata:", err);
      }
    };
    loadTrack();
  }, [tracks, trackIds, currentIndex]);

  const goToNext = useCallback(() => {
    if (currentIndex < tracks.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  }, [currentIndex, tracks.length]);

  const goToPrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);

  const reset = useCallback(() => {
    setTracks([]);
    setTrackIds([]);
    setCurrentIndex(0);
    setCurrentMetadata(null);
    setLoading(true);
    setError(null);
    setAlreadyProcessed(0);
  }, []);

  const value: TrackContextValue = {
    // State
    tracks,
    trackIds,
    currentIndex,
    currentMetadata,
    loading,
    error,
    alreadyProcessed,
    // Derived
    currentTrack: tracks[currentIndex] || null,
    currentTrackId: trackIds?.[currentIndex] || null,
    hasNextTrack: currentIndex < tracks.length - 1,
    hasPreviousTrack: currentIndex > 0,
    totalTracks: tracks.length,
    trackNumber: currentIndex + 1,
    // Actions
    goToNext,
    goToPrevious,
    setTracks,
    setCurrentIndex,
    setError,
    reset,
  };

  return <TrackContext.Provider value={value}>{children}</TrackContext.Provider>;
}

export function useTrack() {
  const context = useContext(TrackContext);
  if (!context) {
    throw new Error("useTrack must be used within TrackController");
  }
  return context;
}
