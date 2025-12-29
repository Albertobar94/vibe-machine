"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, FolderOpen, Trophy } from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";

import { OperationQueueIndicator } from "@/components/operation-queue-indicator";
import { Button } from "@/components/ui/button";
import { useOperationQueue } from "@/lib/file-operations";
import { useKeyboardShortcuts } from "@/lib/keyboard";
import { logger } from "@/lib/logger";
import { useApp } from "@/lib/store";
import { prefetchTracks, removeArtwork } from "@/lib/tauri";
import type { SessionMode } from "@/lib/types";

import { PlayerController, useAudio, useDecision, useSmartPlay, useTrack } from "../controllers";
import { KeyboardLegend } from "./keyboard-legend";
import { TrackDisplay } from "./track-display";

// Re-export Decision type for backwards compatibility
export type Decision =
  | "like" // Move to destination (if destination exists) or keep in place
  | "edit" // Move to edit folder (if enabled)
  | "dislike" // Move to trash
  | "skip" // Skip without processing
  | "quit"; // End session

interface PlayerInterfaceProps {
  sourcePath: string;
  destinationPath: string;
  tracks: string[];
  trackIds: string[];
  alreadyProcessed: number;
  onSessionEnd: (stats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  }) => void;
  onBack: () => void;
  onTrackDecided: (
    decision: "like" | "dislike" | "skip" | "edit",
    hasArtwork?: boolean,
    inPlace?: boolean
  ) => void;
  sessionStats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
    edited: number;
  };
  onArtworkChange?: (url: string | null) => void;
  sessionMode: SessionMode;
}

export function PlayerInterface(props: PlayerInterfaceProps) {
  return (
    <PlayerController
      sourcePath={props.sourcePath}
      destinationPath={props.destinationPath}
      tracks={props.tracks}
      trackIds={props.trackIds}
      alreadyProcessed={props.alreadyProcessed}
      onTrackDecided={props.onTrackDecided}
      onSessionEnd={props.onSessionEnd}
      sessionStats={props.sessionStats}
      sessionMode={props.sessionMode}
    >
      <PlayerInterfaceInner {...props} />
    </PlayerController>
  );
}

function PlayerInterfaceInner({
  destinationPath,
  onBack,
  sessionStats,
  onArtworkChange,
}: PlayerInterfaceProps) {
  const { profile } = useApp();

  // Use controller hooks
  const {
    tracks,
    currentTrack,
    currentMetadata,
    currentTrackId,
    currentIndex,
    error,
    alreadyProcessed,
    trackNumber,
    totalTracks,
    pendingGenre,
    setPendingGenre,
  } = useTrack();

  // Genre editor state
  const [genreEditorOpen, setGenreEditorOpen] = useState(false);

  const { audioRef, artworkUrl, loadTrackAssets, clearArtwork } = useAudio();
  const { active: smartPlayActive, nextSection, previousSection } = useSmartPlay();
  const { handleDecision, handleReplay } = useDecision();

  // XState file operation queue (for indicator)
  const { queue, completed, failed, currentOperation } = useOperationQueue();

  // Handler for removing artwork via keyboard shortcut
  const handleRemoveArtwork = useCallback(async () => {
    if (!currentMetadata?.filepath) return;
    try {
      await removeArtwork(currentMetadata.filepath);
      clearArtwork();
    } catch (error) {
      logger.error("player", "Failed to remove artwork:", { error });
    }
  }, [currentMetadata, clearArtwork]);

  // Warm cache with first 10 tracks on session start
  useEffect(() => {
    if (tracks.length > 0) {
      const count = Math.min(10, tracks.length);
      logger.section("player", "INITIAL PREFETCH");
      logger.info("player", "Warming cache", { count });
      prefetchTracks(0, count, tracks).catch((err) => {
        logger.error("player", "Initial prefetch failed", { error: err });
      });
    }
  }, [tracks]);

  // Load track assets when metadata changes
  useEffect(() => {
    // #region agent log
    const effectStart = performance.now();
    // #endregion

    if (currentMetadata && currentTrackId) {
      const shortId = currentTrackId.substring(0, 8);
      logger.debug("player", "Loading track assets", { shortId });
      loadTrackAssets(currentTrackId, currentMetadata);
    }

    // #region agent log
    const effectTime = performance.now() - effectStart;
    if (effectTime > 16) {
      logger.perf("player", "useEffect[metadata] exceeded 16ms", effectTime, {
        has_metadata: !!currentMetadata,
        has_track_id: !!currentTrackId,
      });
    }
    // #endregion
  }, [currentMetadata, currentTrackId, loadTrackAssets]);

  // Notify parent of artwork changes for global AnimatedBackground
  useEffect(() => {
    onArtworkChange?.(artworkUrl);
  }, [artworkUrl, onArtworkChange]);

  // Handler to open genre editor
  const handleOpenGenreEditor = useCallback(() => {
    setGenreEditorOpen(true);
  }, []);

  // Enable keyboard shortcuts
  useKeyboardShortcuts(
    handleDecision,
    handleReplay,
    !!destinationPath,
    audioRef,
    smartPlayActive,
    () => nextSection(),
    () => previousSection(),
    profile.editFolder.enabled && !!profile.editFolder.folderPath,
    handleRemoveArtwork,
    handleOpenGenreEditor
  );

  if (error === "all_processed") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="flex h-32 w-32 items-center justify-center rounded-full bg-theme-success-10"
        >
          <Trophy className="h-16 w-16 text-theme-success" />
        </motion.div>
        <div className="max-w-md text-center">
          <h3 className="mb-3 text-2xl font-bold text-theme">All Caught Up!</h3>
          <p className="mb-4 text-theme-muted">
            You've already processed all {alreadyProcessed} tracks in this folder.
          </p>
          <p className="mb-6 text-sm text-theme-muted">
            To start fresh, open History and clear the history for this folder.
          </p>
          <Button onClick={onBack} variant="outline" className="gap-2 bg-white/[0.03] border-theme">
            <ArrowLeft className="h-4 w-4" />
            Back to Folder Selection
          </Button>
        </div>
      </div>
    );
  }

  if (error || tracks.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="flex h-32 w-32 items-center justify-center rounded-full bg-theme-primary-10"
        >
          <FolderOpen className="h-16 w-16 text-theme-primary" />
        </motion.div>
        <div className="max-w-md text-center">
          <h3 className="mb-3 text-2xl font-bold text-theme">No Tracks Found</h3>
          <p className="mb-4 text-theme-muted">
            The selected folder doesn't contain any supported audio files (MP3, WAV, FLAC, M4A,
            AIFF).
          </p>
          <Button onClick={onBack} variant="outline" className="gap-2 bg-white/[0.03] border-theme">
            <ArrowLeft className="h-4 w-4" />
            Back to Folder Selection
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden"
      data-testid="player-container"
    >
      {/* Keyboard Legend */}
      <KeyboardLegend />

      {/* Main Content - Track Display fills the card */}
      <main
        className="flex flex-1 flex-col overflow-hidden"
        role="main"
        aria-label="Track review interface"
      >
        <AnimatePresence mode="wait">
          {currentMetadata && currentMetadata.filepath === currentTrack && (
            <motion.div
              key={`track-${currentIndex}`}
              initial={{ opacity: 0, x: 100, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -100, scale: 0.95 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="flex-1"
            >
              <TrackDisplay
                metadata={currentMetadata}
                audioRef={audioRef}
                onDecision={handleDecision}
                hasDestination={!!destinationPath}
                currentTrack={trackNumber}
                totalTracks={totalTracks}
                stats={sessionStats}
                pendingGenre={pendingGenre}
                onGenreChange={setPendingGenre}
                genreEditorOpen={genreEditorOpen}
                onOpenGenreEditor={handleOpenGenreEditor}
                onCloseGenreEditor={() => setGenreEditorOpen(false)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Operation Queue Indicator */}
      <OperationQueueIndicator
        operations={[
          ...queue.map((item) => ({
            id: item.operation.id,
            type: item.operation.type,
            track: item.operation.sourcePath,
            status: item.status as "pending" | "processing" | "completed" | "error",
          })),
          ...(currentOperation
            ? [
                {
                  id: currentOperation.operation.id,
                  type: currentOperation.operation.type,
                  track: currentOperation.operation.sourcePath,
                  status: currentOperation.status as
                    | "pending"
                    | "processing"
                    | "completed"
                    | "error",
                },
              ]
            : []),
          ...completed.map((item) => ({
            id: item.operation.id,
            type: item.operation.type,
            track: item.operation.sourcePath,
            status: "completed" as const,
          })),
          ...failed.map((item) => ({
            id: item.operation.id,
            type: item.operation.type,
            track: item.operation.sourcePath,
            status: "error" as const,
          })),
        ]}
      />
    </div>
  );
}
