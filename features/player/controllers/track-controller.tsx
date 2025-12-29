"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { logger } from "@/lib/logger";
import { ensureTrackCached, fetchCachedMetadata, getTrackMetadata } from "@/lib/tauri";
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
  const [pendingGenre, setPendingGenre] = useState<string | null>(null);

  // Ref to track the latest requested index for metadata loading
  // This prevents stale async metadata from overwriting current track during rapid skipping
  const latestRequestedIndexRef = useRef<number>(0);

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
    // #region agent log
    const effectStart = performance.now();
    // #endregion

    // Capture the index we're loading for - used to detect stale async results
    const requestedIndex = currentIndex;
    latestRequestedIndexRef.current = requestedIndex;

    const loadTrack = async () => {
      if (tracks.length === 0 || requestedIndex >= tracks.length) return;
      if (trackIds.length === 0) return;

      const trackId = trackIds[requestedIndex];
      const filepath = tracks[requestedIndex];
      const filename = filepath.split("/").pop();
      const shortId = trackId.substring(0, 8);

      logger.debug("track", "Loading track", {
        index: requestedIndex + 1,
        total: tracks.length,
        filename,
      });
      const loadStart = performance.now();

      try {
        // Try asset:// protocol first (cache hit)
        logger.debug("track", "Trying cache", { shortId });
        const cached = await fetchCachedMetadata(trackId);

        // Check if we're still on the same track AFTER async operation
        // (prevent stale updates during rapid skipping)
        if (latestRequestedIndexRef.current !== requestedIndex) {
          logger.debug("track", "Skipping stale cache metadata", {
            requested: requestedIndex + 1,
            current: latestRequestedIndexRef.current + 1,
          });
          return;
        }

        if (cached) {
          const elapsed = performance.now() - loadStart;
          logger.perf("track", "Metadata loaded from CACHE", elapsed, { shortId });
          setCurrentMetadata(cached.metadata);
          return;
        }

        // Cache miss - fall back to IPC immediately
        logger.debug("track", "Cache miss, falling back to IPC", { filename });
        const metadata = await getTrackMetadata(filepath);

        // Check again AFTER IPC call (prevent stale updates)
        if (latestRequestedIndexRef.current !== requestedIndex) {
          logger.debug("track", "Skipping stale IPC metadata", {
            requested: requestedIndex + 1,
            current: latestRequestedIndexRef.current + 1,
          });
          return;
        }

        const elapsed = performance.now() - loadStart;
        logger.perf("track", "Metadata loaded from IPC", elapsed, { filename });
        setCurrentMetadata(metadata);

        // Safety net: ensure full track is cached for audio/artwork
        // This should rarely happen - prefetch should keep cache ahead
        logger.debug("track", "Ensuring full track cached (safety net)", { filename });
        await ensureTrackCached(filepath);
      } catch (err) {
        logger.error("track", "Failed to load metadata", { error: err });
      }

      // #region agent log
      const effectTime = performance.now() - effectStart;
      if (effectTime > 16) {
        logger.perf("track", "useEffect[track] exceeded 16ms", effectTime, {
          current_index: requestedIndex,
          total_tracks: tracks.length,
        });
      }
      // #endregion
    };
    loadTrack();
  }, [tracks, trackIds, currentIndex]);

  const goToNext = useCallback(() => {
    // #region agent log
    const perfTimer = logger.startTimer("track", "goToNext");
    const startTime = performance.now();
    // #endregion

    if (currentIndex < tracks.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setPendingGenre(null); // Reset pending genre on track change
    }

    // #region agent log
    const elapsed = performance.now() - startTime;
    perfTimer.end({
      from_index: currentIndex,
      to_index: currentIndex + 1,
      total_tracks: tracks.length,
    });
    logger.perf("track", "Track advanced", elapsed, {
      from_index: currentIndex,
      to_index: currentIndex + 1,
      exceeds_16ms: elapsed > 16,
    });
    // #endregion
  }, [currentIndex, tracks.length]);

  const goToPrevious = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setPendingGenre(null); // Reset pending genre on track change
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
    // Genre editing
    pendingGenre,
    setPendingGenre,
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
