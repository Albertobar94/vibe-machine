"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

import { useOperationQueue } from "@/lib/file-operations";
import { logger } from "@/lib/logger";
import { useApp } from "@/lib/store";
import { markLiked, notifyTrackChanged } from "@/lib/tauri";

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
  children: React.ReactNode;
}

export function DecisionController({
  destinationPath,
  onTrackDecided,
  onSessionEnd,
  sessionStats,
  children,
}: DecisionControllerProps) {
  const { profile } = useApp();
  const { tracks, currentIndex, currentMetadata, goToNext, hasNextTrack } = useTrack();
  const { audioRef } = useAudio();
  const { active: smartPlayActive, replay } = useSmartPlay();
  const { enqueueMoveFile, enqueueTrashFile } = useOperationQueue();

  const [isProcessing, setIsProcessing] = useState(false);
  const [lastDecision, setLastDecision] = useState<Decision | null>(null);

  const handleDecision = useCallback(
    async (decision: Decision) => {
      if (!currentMetadata) return;

      const currentTrack = tracks[currentIndex];
      setIsProcessing(true);
      setLastDecision(decision);

      try {
        // Handle quit separately (doesn't update track stats)
        if (decision === "quit") {
          onSessionEnd(sessionStats);
          return;
        }

        // Notify parent to update stats in appMachine
        onTrackDecided(decision, currentMetadata.hasArtwork, !destinationPath);

        // Process the decision using XState file operation queue
        switch (decision) {
          case "like":
            if (destinationPath) {
              // Move to destination folder using XState queue
              enqueueMoveFile(currentTrack, destinationPath);
            }
            // Mark as liked in history
            await markLiked(currentTrack, "like");
            break;

          case "edit":
            if (profile.editFolder.enabled && profile.editFolder.folderPath) {
              // Move to edit folder using XState queue
              enqueueMoveFile(currentTrack, profile.editFolder.folderPath);
            }
            // Mark as edited in history
            await markLiked(currentTrack, "edit");
            break;

          case "dislike":
            // Move to trash using XState queue
            enqueueTrashFile(currentTrack);
            // Mark as disliked in history
            await markLiked(currentTrack, "dislike");
            break;

          case "skip":
            // Skip only marks history, no file operation
            await markLiked(currentTrack, "skip");
            break;
        }

        // Notify Rust backend to prefetch next 9 tracks (non-blocking, fire-and-forget)
        // This triggers the 100ms debouncer in Rust for rapid key presses
        notifyTrackChanged(currentIndex, currentTrack, decision, tracks.length, tracks);

        // Move to next track immediately
        if (hasNextTrack) {
          goToNext();
        } else {
          // Session ended
          onSessionEnd(sessionStats);
        }
      } catch (err) {
        logger.error("decision", "Action failed", { error: err });
      } finally {
        setIsProcessing(false);
      }
    },
    [
      currentMetadata,
      currentIndex,
      tracks,
      destinationPath,
      sessionStats,
      onSessionEnd,
      onTrackDecided,
      profile,
      enqueueMoveFile,
      enqueueTrashFile,
      hasNextTrack,
      goToNext,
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
