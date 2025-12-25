"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, FolderOpen, Loader2, Trophy } from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";

import { OperationQueueIndicator } from "@/components/operation-queue-indicator";
import { Button } from "@/components/ui/button";
import { useOperationQueue } from "@/lib/file-operations";
import { useKeyboardShortcuts } from "@/lib/keyboard";
import { useApp } from "@/lib/store";
import { getTrackMetadata, markLiked, scanFolder, type TrackMetadata } from "@/lib/tauri";

import { AnimatedBackground } from "./animated-background";
import { KeyboardLegend } from "./keyboard-legend";
import { TrackDisplay } from "./track-display";

interface PlayerInterfaceProps {
  sourcePath: string;
  destinationPath: string;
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
}

export type Decision =
  | "like" // Move to destination (if destination exists) or keep in place
  | "edit" // Move to edit folder (if enabled)
  | "dislike" // Move to trash
  | "skip" // Skip without processing
  | "quit"; // End session

export function PlayerInterface({
  sourcePath,
  destinationPath,
  onSessionEnd,
  onBack,
  onTrackDecided,
  sessionStats,
}: PlayerInterfaceProps) {
  const { profile } = useApp();
  const [tracks, setTracks] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentMetadata, setCurrentMetadata] = useState<TrackMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alreadyProcessed, setAlreadyProcessed] = useState(0);
  const [smartPlayActive, setSmartPlayActive] = useState(false);
  const [currentArtwork, setCurrentArtwork] = useState<string | null>(null);
  const smartPlayStopRef = useRef<(() => void) | null>(null);
  const smartPlayNextRef = useRef<(() => void) | null>(null);
  const smartPlayPrevRef = useRef<(() => void) | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const audioRefB = useRef<HTMLAudioElement>(null); // Second audio element for A/B crossfade

  // XState file operation queue
  const { enqueueMoveFile, enqueueTrashFile, queue, completed, failed, currentOperation } =
    useOperationQueue();

  // Scan folder on mount
  useEffect(() => {
    const scan = async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await scanFolder(sourcePath);
        setAlreadyProcessed(result.alreadyLiked);
        if (result.tracks.length === 0 && result.alreadyLiked === 0) {
          setError("No audio files found");
        } else if (result.tracks.length === 0 && result.alreadyLiked > 0) {
          setError("all_processed");
        }
        setTracks(result.tracks);
      } catch (err) {
        setError("Failed to scan folder");
        console.error(err);
      }
      setLoading(false);
    };
    scan();
  }, [sourcePath]);

  // Load metadata when track changes
  useEffect(() => {
    const loadTrack = async () => {
      if (tracks.length === 0 || currentIndex >= tracks.length) return;

      try {
        const metadata = await getTrackMetadata(tracks[currentIndex]);
        setCurrentMetadata(metadata);
      } catch (err) {
        console.error("Failed to load metadata:", err);
      }
    };
    loadTrack();
  }, [tracks, currentIndex]);

  const handleReplay = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(console.error);
    }
  }, []);

  const handleDecision = useCallback(
    async (decision: Decision) => {
      if (!currentMetadata) return;

      const currentTrack = tracks[currentIndex];

      try {
        // Handle quit separately (doesn't update track stats)
        if (decision === "quit") {
          onSessionEnd(sessionStats);
          return;
        }

        // Notify parent to update stats in appMachine for all other decisions
        onTrackDecided(decision, currentMetadata.hasArtwork, !destinationPath);

        // Process the decision using XState queue
        switch (decision) {
          case "like":
            if (destinationPath) {
              // Move to destination folder using XState queue
              enqueueMoveFile(currentTrack, destinationPath);
            }
            // Mark as liked in history (always, whether moved or kept in place)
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

        // Move to next track immediately (no delay for instant response)
        if (currentIndex < tracks.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          // Session ended - stats already in appMachine
          onSessionEnd(sessionStats);
        }
      } catch (err) {
        console.error("Action failed:", err);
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
    ]
  );

  // Enable keyboard shortcuts
  useKeyboardShortcuts(
    handleDecision,
    handleReplay,
    !!destinationPath,
    audioRef,
    smartPlayActive,
    () => smartPlayNextRef.current?.(),
    () => smartPlayPrevRef.current?.(),
    profile.editFolder.enabled && !!profile.editFolder.folderPath
  );

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="h-16 w-16 text-theme-primary" />
        </motion.div>
        <div className="text-center">
          <p className="mb-2 text-xl font-semibold text-theme">Scanning folder...</p>
          <p className="text-theme-muted">Finding your tracks</p>
        </div>
      </div>
    );
  }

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
          {alreadyProcessed > 0 && (
            <p className="mb-4 flex items-center justify-center gap-2 text-sm text-theme-muted">
              <AlertCircle className="h-4 w-4" />
              {alreadyProcessed} tracks were already processed
            </p>
          )}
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
      {/* Dual audio elements for instant crossfade (A/B pattern) */}
      <audio
        ref={audioRef}
        preload="auto"
        aria-label="Track audio player A"
        data-audio-element="A"
        className="hidden"
      />
      <audio
        ref={audioRefB}
        preload="auto"
        aria-label="Track audio player B"
        data-audio-element="B"
        className="hidden"
      />

      {/* Animated Background */}
      <AnimatedBackground artworkUrl={currentArtwork} />

      {/* Keyboard Legend */}
      <KeyboardLegend />

      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Main Content - Centered card */}
        <main
          className="flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-6 lg:p-8"
          role="main"
          aria-label="Track review interface"
        >
          <AnimatePresence mode="wait">
            {currentMetadata && (
              <motion.div
                key={currentMetadata.filepath}
                initial={{ opacity: 0, x: 100, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -100, scale: 0.95 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="w-full max-w-5xl"
              >
                <TrackDisplay
                  metadata={currentMetadata}
                  audioRef={audioRef}
                  onDecision={handleDecision}
                  hasDestination={!!destinationPath}
                  hasEditFolder={profile.editFolder.enabled && !!profile.editFolder.folderPath}
                  onSmartPlayStopReady={(stopFn) => {
                    smartPlayStopRef.current = stopFn;
                  }}
                  onSmartPlayNavigationReady={(nextFn, prevFn) => {
                    smartPlayNextRef.current = nextFn;
                    smartPlayPrevRef.current = prevFn;
                  }}
                  onSmartPlayStateChange={setSmartPlayActive}
                  onArtworkChange={setCurrentArtwork}
                  currentTrack={currentIndex + 1}
                  totalTracks={tracks.length}
                  stats={sessionStats}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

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
