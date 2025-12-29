"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { isFeatureEnabled } from "@/lib/feature-flags";
import { useOperationQueue } from "@/lib/file-operations";
import { logger } from "@/lib/logger";
import { useApp } from "@/lib/store";
import { markDecision, notifyTrackChanged, setTrackGenre } from "@/lib/tauri";
import type { SessionMode } from "@/lib/types";

import type { Decision } from "../components/player-interface";
import { useAudio } from "./audio-controller";
import { useSmartPlay } from "./smartplay-controller";
import { useTrack } from "./track-controller";
import type { DecisionContextValue, SessionStats } from "./types";

const DecisionContext = createContext<DecisionContextValue | undefined>(undefined);

interface DecisionControllerProps {
  destinationPath: string;
  onTrackDecided: (
    decision: "like" | "dislike" | "skip" | "edit",
    hasArtwork?: boolean,
    inPlace?: boolean
  ) => void;
  onSessionEnd: (stats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  }) => void;
  sessionStats: SessionStats;
  sessionMode: SessionMode;
  children: React.ReactNode;
}

export function DecisionController({
  destinationPath,
  onTrackDecided,
  onSessionEnd,
  sessionStats,
  sessionMode,
  children,
}: DecisionControllerProps) {
  const { profile } = useApp();
  const { tracks, currentIndex, currentMetadata, goToNext, pendingGenre, setPendingGenre } =
    useTrack();
  const { audioRef } = useAudio();
  const { active: smartPlayActive, replay } = useSmartPlay();
  const { enqueueMoveFile, enqueueTrashFile } = useOperationQueue();

  const [isProcessing, setIsProcessing] = useState(false);
  const [lastDecision, setLastDecision] = useState<Decision | null>(null);

  // Ref to track the actual pending index for rapid decisions
  // This prevents stale closure issues where currentIndex hasn't updated yet
  const pendingIndexRef = useRef<number | null>(null);

  // Sync pendingIndexRef with currentIndex when React state catches up
  // This handles the case where React batches updates and we need to reset
  useEffect(() => {
    // If pending index matches current index, reset it (React caught up)
    if (pendingIndexRef.current !== null && pendingIndexRef.current <= currentIndex) {
      pendingIndexRef.current = null;
    }
  }, [currentIndex]);

  const handleDecision = useCallback(
    async (decision: Decision) => {
      // #region agent log
      const perfTimer = logger.startTimer("decision", "handleDecision");
      const keydownTime = performance.now();
      // #endregion

      if (!currentMetadata) {
        // #region agent log
        perfTimer.end({ decision, error: "no_metadata" });
        // #endregion
        return;
      }

      // Use pending index if set (for rapid decisions), otherwise use currentIndex
      const effectiveIndex = pendingIndexRef.current ?? currentIndex;

      // Guard against processing the same track twice in rapid succession
      if (effectiveIndex >= tracks.length) {
        logger.debug("decision", "Index out of bounds, skipping", {
          effectiveIndex,
          tracksLength: tracks.length,
        });
        return;
      }

      const currentTrack = tracks[effectiveIndex];

      // Set pending index to next track immediately (before async operations)
      pendingIndexRef.current = effectiveIndex + 1;

      setIsProcessing(true);
      setLastDecision(decision);

      try {
        // Handle quit separately (doesn't update track stats)
        if (decision === "quit") {
          onSessionEnd(sessionStats);
          return;
        }

        // Write pending genre to file if it exists (fire-and-forget)
        if (pendingGenre && currentMetadata.filepath) {
          setTrackGenre(currentMetadata.filepath, pendingGenre)
            .then(() => {
              logger.info("decision", "Genre written to file", {
                genre: pendingGenre,
                filename: currentMetadata.filepath.split("/").pop(),
              });
            })
            .catch((err) => {
              logger.error("decision", "Failed to write genre", { error: err });
            });
          // Clear pending genre after queueing write
          setPendingGenre(null);
        }

        // Notify parent to update stats in appMachine
        onTrackDecided(decision, currentMetadata.hasArtwork, !destinationPath);

        // Process the decision using XState file operation queue
        // History writes are fire-and-forget (non-blocking) to enable rapid decisions
        switch (decision) {
          case "like":
            // In "dig" mode with destination: move to destination folder
            // In "curate" mode or no destination: just mark as liked (no file move)
            if (sessionMode === "dig" && destinationPath) {
              enqueueMoveFile(currentTrack, destinationPath);
            }
            // Mark as liked in history (fire-and-forget)
            markDecision(currentTrack, "like").catch((err) =>
              logger.error("decision", "Failed to mark liked", { error: err })
            );
            break;

          case "edit":
            if (
              isFeatureEnabled("editFolder") &&
              profile.editFolder.enabled &&
              profile.editFolder.folderPath
            ) {
              // Move to edit folder using XState queue
              enqueueMoveFile(currentTrack, profile.editFolder.folderPath);
              // Mark as edited in history (fire-and-forget)
              markDecision(currentTrack, "edit").catch((err) =>
                logger.error("decision", "Failed to mark edited", { error: err })
              );
            }
            break;

          case "dislike":
            // Move to trash using XState queue
            enqueueTrashFile(currentTrack);
            // Mark as disliked in history (fire-and-forget)
            markDecision(currentTrack, "dislike").catch((err) =>
              logger.error("decision", "Failed to mark disliked", { error: err })
            );
            break;

          case "skip":
            // Skip only marks history, no file operation (fire-and-forget)
            markDecision(currentTrack, "skip").catch((err) =>
              logger.error("decision", "Failed to mark skipped", { error: err })
            );
            break;
        }

        // Notify Rust backend to prefetch next tracks (non-blocking, fire-and-forget)
        notifyTrackChanged(effectiveIndex, currentTrack, decision, tracks.length, tracks);

        // Check if there are more tracks
        const hasMore = effectiveIndex < tracks.length - 1;

        // Move to next track immediately
        if (hasMore) {
          goToNext();
        } else {
          // Session ended - reset pending index
          pendingIndexRef.current = null;
          onSessionEnd(sessionStats);
        }

        // #region agent log
        const totalTime = performance.now() - keydownTime;
        perfTimer.end({
          decision,
          total_ms: totalTime,
          track_index: effectiveIndex,
          has_next: hasMore,
        });
        logger.perf("decision", "Decision complete", totalTime, {
          decision,
          exceeds_16ms: totalTime > 16,
        });
        // #endregion
      } catch (err) {
        logger.error("decision", "Action failed", { error: err });
        // #region agent log
        perfTimer.end({ decision, error: String(err) });
        // #endregion
      } finally {
        setIsProcessing(false);
      }
    },
    [
      currentMetadata,
      currentIndex,
      tracks,
      destinationPath,
      sessionMode,
      sessionStats,
      onSessionEnd,
      onTrackDecided,
      profile,
      enqueueMoveFile,
      enqueueTrashFile,
      goToNext,
      pendingGenre,
      setPendingGenre,
    ]
  );

  const handleReplay = useCallback(() => {
    if (smartPlayActive) {
      replay();
    } else if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current
        .play()
        .catch((err) => logger.error("decision", "Failed to play", { error: err }));
    }
  }, [smartPlayActive, replay, audioRef]);

  const value: DecisionContextValue = {
    handleDecision,
    handleReplay,
    isProcessing,
    lastDecision,
  };

  return <DecisionContext.Provider value={value}>{children}</DecisionContext.Provider>;
}

export function useDecision() {
  const context = useContext(DecisionContext);
  if (!context) {
    throw new Error("useDecision must be used within DecisionController");
  }
  return context;
}
