"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrackDisplay } from "./track-display";
import { ControlButtons } from "./control-buttons";
import { KeyboardLegend } from "./keyboard-legend";
import { AnimatedBackground } from "./animated-background";
import { StatsBar } from "@/features/session/components/stats-bar";
import { OperationQueueIndicator } from "@/features/file-operations/components/operation-queue-indicator";
import { Loader2, FolderOpen, Trophy, AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  scanFolder,
  getTrackMetadata,
  moveFile,
  moveToTrash,
  markLiked,
  removeArtwork,
  type TrackMetadata,
} from "@/lib/tauri";
import { useKeyboardShortcuts } from "@/lib/keyboard";
import { useApp } from "@/lib/store";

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
}: PlayerInterfaceProps) {
  const { profile } = useApp();
  const [tracks, setTracks] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentMetadata, setCurrentMetadata] = useState<TrackMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alreadyProcessed, setAlreadyProcessed] = useState(0);
  const [stats, setStats] = useState({
    total: 0,
    liked: 0,
    edited: 0,
    disliked: 0,
    skipped: 0,
  });
  const [smartPlayActive, setSmartPlayActive] = useState(false);
  const [currentArtwork, setCurrentArtwork] = useState<string | null>(null);
  const [processingOperation, setProcessingOperation] = useState(false);
  const [operationQueue, setOperationQueue] = useState<
    Array<{
      id: string;
      type: string;
      track: string;
      status: "pending" | "processing" | "completed" | "error";
    }>
  >([]);
  const smartPlayStopRef = useRef<(() => void) | null>(null);
  const smartPlayNextRef = useRef<(() => void) | null>(null);
  const smartPlayPrevRef = useRef<(() => void) | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const operationIdCounter = useRef(0);

  // Get trash path from source
  const trashPath = `${sourcePath}/.vibe_machine_trash`;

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
        // Initialize stats with total track count
        setStats({
          total: result.tracks.length,
          liked: 0,
          edited: 0,
          disliked: 0,
          skipped: 0,
        });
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
      const opId = `op-${++operationIdCounter.current}`;

      // Queue the operation for background processing
      const queueOperation = (type: string) => {
        setOperationQueue((prev) => [
          ...prev,
          { id: opId, type, track: currentTrack, status: "pending" },
        ]);
      };

      try {
        // Update stats immediately for instant UI feedback
        switch (decision) {
          case "like":
            setStats((prev) => ({ ...prev, liked: prev.liked + 1 }));
            if (destinationPath) {
              // Move to destination folder
              queueOperation("move");
              processFileOperation(opId, async () => {
                await moveFile(currentTrack, destinationPath, false);
                await markLiked(currentTrack, "like");
              });
            } else {
              // Keep in place
              queueOperation("keep");
              processFileOperation(opId, async () => {
                await markLiked(currentTrack, "like");
              });
            }
            break;
          case "edit":
            setStats((prev) => ({ ...prev, edited: prev.edited + 1 }));
            if (profile.editFolder.enabled && profile.editFolder.folderPath) {
              // Move to edit folder
              queueOperation("edit");
              processFileOperation(opId, async () => {
                await moveFile(currentTrack, profile.editFolder.folderPath, false);
                await markLiked(currentTrack, "edit");
              });
            }
            break;
          case "dislike":
            setStats((prev) => ({ ...prev, disliked: prev.disliked + 1 }));
            queueOperation("trash");
            processFileOperation(opId, async () => {
              await moveToTrash(currentTrack, trashPath);
              await markLiked(currentTrack, "dislike");
            });
            break;
          case "skip":
            setStats((prev) => ({ ...prev, skipped: prev.skipped + 1 }));
            queueOperation("skip");
            processFileOperation(opId, async () => {
              await markLiked(currentTrack, "skip");
            });
            break;
          case "quit":
            onSessionEnd(stats);
            return;
        }

        // Move to next track immediately (non-blocking)
        await new Promise((resolve) => setTimeout(resolve, 200));

        if (currentIndex < tracks.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          // Use current stats (total is already set from scan, don't increment)
          onSessionEnd(stats);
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
      trashPath,
      stats,
      onSessionEnd,
      profile,
    ]
  );

  // Process file operations in background
  const processFileOperation = useCallback(async (opId: string, operation: () => Promise<void>) => {
    setOperationQueue((prev) =>
      prev.map((op) => (op.id === opId ? { ...op, status: "processing" as const } : op))
    );

    try {
      await operation();
      setOperationQueue((prev) =>
        prev.map((op) => (op.id === opId ? { ...op, status: "completed" as const } : op))
      );

      // Auto-remove completed operations after 3 seconds
      setTimeout(() => {
        setOperationQueue((prev) => prev.filter((op) => op.id !== opId));
      }, 3000);
    } catch (error) {
      console.error("File operation failed:", error);
      setOperationQueue((prev) =>
        prev.map((op) => (op.id === opId ? { ...op, status: "error" as const } : op))
      );
    }
  }, []);

  // Enable keyboard shortcuts
  useKeyboardShortcuts(
    handleDecision,
    handleReplay,
    !!destinationPath,
    audioRef,
    () => smartPlayStopRef.current?.(),
    smartPlayActive,
    () => smartPlayNextRef.current?.(),
    () => smartPlayPrevRef.current?.(),
    profile.editFolder.enabled && !!profile.editFolder.folderPath
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-6">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="w-16 h-16" style={{ color: "var(--theme-primary)" }} />
        </motion.div>
        <div className="text-center">
          <p className="text-xl font-semibold text-theme mb-2">Scanning folder...</p>
          <p className="text-theme-muted">Finding your tracks</p>
        </div>
      </div>
    );
  }

  if (error === "all_processed") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-8 p-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="w-32 h-32 rounded-full flex items-center justify-center"
          style={{ backgroundColor: "rgba(var(--theme-success-rgb), 0.1)" }}
        >
          <Trophy className="w-16 h-16" style={{ color: "var(--theme-success)" }} />
        </motion.div>
        <div className="text-center max-w-md">
          <h3 className="text-2xl font-bold text-theme mb-3">All Caught Up!</h3>
          <p className="text-theme-muted mb-4">
            You've already processed all {alreadyProcessed} tracks in this folder.
          </p>
          <p className="text-sm text-theme-muted mb-6">
            To start fresh, open History and clear the history for this folder.
          </p>
          <Button
            onClick={onBack}
            variant="outline"
            className="gap-2"
            style={{
              borderColor: "var(--theme-border)",
              backgroundColor: "rgba(255,255,255,0.03)",
            }}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Folder Selection
          </Button>
        </div>
      </div>
    );
  }

  if (error || tracks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-8 p-4">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="w-32 h-32 rounded-full flex items-center justify-center"
          style={{ backgroundColor: "rgba(var(--theme-primary-rgb), 0.1)" }}
        >
          <FolderOpen className="w-16 h-16" style={{ color: "var(--theme-primary)" }} />
        </motion.div>
        <div className="text-center max-w-md">
          <h3 className="text-2xl font-bold text-theme mb-3">No Tracks Found</h3>
          <p className="text-theme-muted mb-4">
            The selected folder doesn't contain any supported audio files (MP3, WAV, FLAC, M4A,
            AIFF).
          </p>
          {alreadyProcessed > 0 && (
            <p className="text-sm text-theme-muted mb-4 flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {alreadyProcessed} tracks were already processed
            </p>
          )}
          <Button
            onClick={onBack}
            variant="outline"
            className="gap-2"
            style={{
              borderColor: "var(--theme-border)",
              backgroundColor: "rgba(255,255,255,0.03)",
            }}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Folder Selection
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col overflow-hidden relative">
      <audio ref={audioRef} preload="auto" aria-label="Track audio player" />

      {/* Animated Background */}
      <AnimatedBackground artworkUrl={currentArtwork} />

      {/* Keyboard Legend */}
      <KeyboardLegend />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Main Content - Centered card */}
        <main
          className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden"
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
                  stats={stats}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Operation Queue Indicator */}
      <OperationQueueIndicator operations={operationQueue} />
    </div>
  );
}
