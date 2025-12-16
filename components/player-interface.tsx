"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrackDisplay } from "./track-display";
import { ControlButtons } from "./control-buttons";
import { StatsBar } from "./stats-bar";
import { Loader2, FolderOpen, Sparkles, Trophy, Zap, AlertCircle } from "lucide-react";
import {
  scanFolder,
  getTrackMetadata,
  moveFile,
  moveToTrash,
  markLiked,
  removeArtwork,
  type TrackMetadata,
} from "@/lib/tauri";

interface PlayerInterfaceProps {
  sourcePath: string;
  destinationPath: string;
  onSessionEnd: (stats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  }) => void;
}

export type Decision =
  | "like_with_artwork"
  | "like_without_artwork"
  | "keep_in_place"
  | "keep_in_place_no_art"
  | "dislike"
  | "skip"
  | "quit";

export function PlayerInterface({
  sourcePath,
  destinationPath,
  onSessionEnd,
}: PlayerInterfaceProps) {
  const [tracks, setTracks] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentMetadata, setCurrentMetadata] = useState<TrackMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alreadyProcessed, setAlreadyProcessed] = useState(0);
  const [stats, setStats] = useState({
    total: 0,
    liked: 0,
    disliked: 0,
    skipped: 0,
  });
  const [streak, setStreak] = useState(0);
  const [showXpPopup, setShowXpPopup] = useState<{ xp: number; x: number; y: number } | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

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

  const showXp = useCallback((xp: number) => {
    // Show XP popup at random position near center
    const x = window.innerWidth / 2 + (Math.random() - 0.5) * 100;
    const y = window.innerHeight / 2 + (Math.random() - 0.5) * 50;
    setShowXpPopup({ xp, x, y });
    setTimeout(() => setShowXpPopup(null), 1000);
  }, []);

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
        let xpGained = 0;

        switch (decision) {
          case "like_with_artwork":
            if (destinationPath) {
              await moveFile(currentTrack, destinationPath, false);
              await markLiked(currentTrack, "like_with_artwork");
              setStats((prev) => ({ ...prev, liked: prev.liked + 1, total: prev.total + 1 }));
              setStreak((prev) => prev + 1);
              xpGained = 100;
            }
            break;
          case "like_without_artwork":
            if (destinationPath) {
              await moveFile(currentTrack, destinationPath, true);
              await markLiked(currentTrack, "like_without_artwork");
              setStats((prev) => ({ ...prev, liked: prev.liked + 1, total: prev.total + 1 }));
              setStreak((prev) => prev + 1);
              xpGained = 100;
            }
            break;
          case "keep_in_place":
            await markLiked(currentTrack, "keep_in_place");
            setStats((prev) => ({ ...prev, liked: prev.liked + 1, total: prev.total + 1 }));
            setStreak((prev) => prev + 1);
            xpGained = 100;
            break;
          case "keep_in_place_no_art":
            await removeArtwork(currentTrack);
            await markLiked(currentTrack, "keep_in_place_no_art");
            setStats((prev) => ({ ...prev, liked: prev.liked + 1, total: prev.total + 1 }));
            setStreak((prev) => prev + 1);
            xpGained = 100;
            break;
          case "dislike":
            await moveToTrash(currentTrack, trashPath);
            await markLiked(currentTrack, "dislike"); // Save dislike to history
            setStats((prev) => ({ ...prev, disliked: prev.disliked + 1, total: prev.total + 1 }));
            setStreak(0);
            xpGained = 50;
            break;
          case "skip":
            await markLiked(currentTrack, "skip"); // Save skip to history
            setStats((prev) => ({ ...prev, skipped: prev.skipped + 1, total: prev.total + 1 }));
            setStreak(0);
            xpGained = 10;
            break;
          case "quit":
            onSessionEnd(stats);
            return;
        }

        // Show XP gained
        if (xpGained > 0) {
          showXp(xpGained);
        }

        // Brief delay for animation
        await new Promise((resolve) => setTimeout(resolve, 250));

        if (currentIndex < tracks.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          onSessionEnd({ ...stats, total: stats.total + 1 });
        }
      } catch (err) {
        console.error("Action failed:", err);
      }
    },
    [currentMetadata, currentIndex, tracks, destinationPath, trashPath, stats, onSessionEnd, showXp]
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
          <p className="text-sm text-theme-muted">
            To start fresh, open History and clear the history for this folder.
          </p>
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
          <p className="text-theme-muted">
            The selected folder doesn't contain any supported audio files (MP3, WAV, FLAC, M4A,
            AIFF).
          </p>
          {alreadyProcessed > 0 && (
            <p className="text-sm text-theme-muted mt-4 flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {alreadyProcessed} tracks were already processed
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <audio ref={audioRef} preload="auto" />

      {/* XP Popup */}
      <AnimatePresence>
        {showXpPopup && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 0 }}
            animate={{ opacity: 1, scale: 1, y: -50 }}
            exit={{ opacity: 0, y: -100 }}
            className="fixed z-50 pointer-events-none flex items-center gap-2 px-4 py-2 rounded-full"
            style={{
              left: showXpPopup.x,
              top: showXpPopup.y,
              backgroundColor: "var(--theme-primary)",
              boxShadow: "0 4px 20px rgba(var(--theme-primary-rgb), 0.5)",
            }}
          >
            <Zap className="w-5 h-5 text-black" />
            <span className="text-lg font-black text-black">+{showXpPopup.xp} XP</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Streak Celebration */}
      <AnimatePresence>
        {streak === 5 && (
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none"
          >
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 0.5 }}
              className="flex items-center gap-3 px-6 py-4 rounded-2xl"
              style={{
                background: "linear-gradient(135deg, #f97316, #ef4444)",
                boxShadow: "0 10px 40px rgba(249, 115, 22, 0.5)",
              }}
            >
              <Trophy className="w-8 h-8 text-white" />
              <span className="text-2xl font-black text-white">5 STREAK!</span>
              <Sparkles className="w-6 h-6 text-yellow-300" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col pb-48">
        {/* Header */}
        <div className="p-4 sm:p-6 pb-0">
          <StatsBar
            currentTrack={currentIndex + 1}
            totalTracks={tracks.length}
            stats={stats}
            streak={streak}
          />
        </div>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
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
                <TrackDisplay metadata={currentMetadata} audioRef={audioRef} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Controls */}
      <ControlButtons
        onDecision={handleDecision}
        onReplay={handleReplay}
        hasDestination={!!destinationPath}
        hasArtwork={currentMetadata?.hasArtwork || false}
      />
    </div>
  );
}
