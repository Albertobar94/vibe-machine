"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { logger } from "@/lib/logger";
import { fetchCachedMetadata, getTrackMetadata } from "@/lib/tauri";
import type { TrackMetadata } from "@/lib/types";

import type { TrackContextValue } from "./types";

const TrackContext = createContext<TrackContextValue | undefined>(undefined);

interface TrackControllerProps {
  sourcePath: string;
  tracks: string[];
  trackIds: string[];
  alreadyProcessed: number;
  children: React.ReactNode;
}

export function TrackController({
  sourcePath,
  tracks,
  trackIds,
  alreadyProcessed,
  children,
}: TrackControllerProps) {
  // Tracks come from appMachine - NO scanning or cache clearing here!
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentMetadata, setCurrentMetadata] = useState<TrackMetadata | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Computed state - no loading since tracks already scanned by appMachine
  const loading = false;

  // Compute error state from props (no setState in effect needed)
  const computedError =
    tracks.length === 0 && alreadyProcessed > 0
      ? "all_processed"
      : tracks.length === 0
        ? "No audio files found"
        : error;

  // Log mount for debugging (no scanning!)
  useEffect(() => {
    logger.section("track", "TrackController mounted");
    logger.info("track", "TrackController initialized", {
      sourcePath,
      trackCount: tracks.length,
      alreadyProcessed,
    });
  }, [sourcePath, tracks.length, alreadyProcessed]);

  // Load metadata when track changes - try cache first, fall back to IPC
  useEffect(() => {
    const loadTrack = async () => {
      if (tracks.length === 0 || currentIndex >= tracks.length) return;
      if (trackIds.length === 0) return;

      const trackId = trackIds[currentIndex];
      const filepath = tracks[currentIndex];
      const filename = filepath.split("/").pop();
      const shortId = trackId.substring(0, 8);

      logger.debug("track", "Loading track", {
        index: currentIndex + 1,
        total: tracks.length,
        filename,
      });
      const loadStart = performance.now();

      try {
        // Try asset:// protocol first (cache hit)
        logger.debug("track", "Trying cache", { shortId });
        const cached = await fetchCachedMetadata(trackId);
        if (cached) {
          const elapsed = performance.now() - loadStart;
          logger.perf("track", "Metadata loaded from CACHE", elapsed, { shortId });
          setCurrentMetadata(cached.metadata);
          return;
        }

        // Cache miss - fall back to IPC immediately
        logger.debug("track", "Cache miss, falling back to IPC", { filename });
        const metadata = await getTrackMetadata(filepath);
        const elapsed = performance.now() - loadStart;
        logger.perf("track", "Metadata loaded from IPC", elapsed, { filename });
        setCurrentMetadata(metadata);
      } catch (err) {
        logger.error("track", "Failed to load metadata", { error: err });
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

  const value: TrackContextValue = {
    // State
    tracks,
    trackIds,
    currentIndex,
    currentMetadata,
    loading,
    error: computedError,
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
    setCurrentIndex,
    setError,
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
