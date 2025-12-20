"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Disc3,
  Clock,
  HardDrive,
  Tag,
  Zap,
  KeyRound,
  Volume2,
  Play,
  Pause,
  Calendar,
  Music2,
  Square,
  RotateCcw,
  Heart,
  Trash2,
  SkipForward,
  FolderInput,
} from "lucide-react";
import { formatTime, formatFileSize } from "@/lib/utils";
import { getArtwork, type TrackMetadata } from "@/lib/tauri";
import { motion } from "framer-motion";
import { SeekableProgress } from "./seekable-progress";
import { Decision } from "./player-interface";
import { useApp, SmartPlaySettings } from "@/lib/store";

interface TrackDisplayProps {
  metadata: TrackMetadata;
  audioRef: React.RefObject<HTMLAudioElement>;
  onDecision: (decision: Decision) => void;
  hasDestination: boolean;
  hasEditFolder?: boolean;
  onSmartPlayStopReady?: (stopFn: () => void) => void;
  onSmartPlayNavigationReady?: (nextFn: () => void, prevFn: () => void) => void;
  onSmartPlayStateChange?: (active: boolean) => void;
  onArtworkChange?: (artworkUrl: string | null) => void;
  // Stats for session progress
  currentTrack?: number;
  totalTracks?: number;
  stats?: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  };
}

// Default Smart Play settings as fallback
const defaultSmartPlay: SmartPlaySettings = {
  enabled: true,
  duration: 8,
  timestamps: [45, 90, 180, 270], // 00:45, 01:30, 03:00, 04:30
};

export function TrackDisplay({
  metadata,
  audioRef,
  onDecision,
  hasDestination,
  hasEditFolder = false,
  onSmartPlayStopReady,
  onSmartPlayNavigationReady,
  onSmartPlayStateChange,
  onArtworkChange,
  currentTrack = 1,
  totalTracks = 1,
  stats = { total: 0, liked: 0, disliked: 0, skipped: 0 },
}: TrackDisplayProps) {
  const { profile } = useApp();

  // Get Smart Play settings directly from profile (source of truth)
  const profileSmartPlay = profile.smartPlay || defaultSmartPlay;

  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Smart Play active state (whether it's currently running, not the setting)
  const [smartPlayActive, setSmartPlayActive] = useState(false);
  const [currentSmartPlayIndex, setCurrentSmartPlayIndex] = useState(0);

  // Ref for the animation frame - stores runtime state only
  const smartPlayRef = useRef({
    active: false,
    index: 0,
    startTime: 0,
    isSeeking: false, // Flag to prevent updates during seeking
  });
  const animationFrameRef = useRef<number | null>(null);

  // Keep a stable ref to profile settings for the animation frame callback
  // Update synchronously during render to avoid race conditions
  const settingsRef = useRef(profileSmartPlay);
  settingsRef.current = profileSmartPlay; // Always keep in sync

  // Load artwork
  useEffect(() => {
    const loadArtwork = async () => {
      try {
        setArtworkUrl(null);
        if (onArtworkChange) {
          onArtworkChange(null);
        }
        if (metadata.hasArtwork) {
          const artwork = await getArtwork(metadata.filepath);
          if (artwork) {
            const url = `data:image/jpeg;base64,${artwork}`;
            setArtworkUrl(url);
            if (onArtworkChange) {
              onArtworkChange(url);
            }
          }
        }
      } catch (error) {
        console.error("Error loading artwork:", error);
      }
    };
    loadArtwork();
  }, [metadata, onArtworkChange]);

  // Setup audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !metadata.filepath) return;

    // Reset state
    setCurrentTime(0);
    setDuration(metadata.duration || 0);
    setIsLoaded(false);
    setIsPlaying(false);
    setSmartPlayActive(false);
    setCurrentSmartPlayIndex(0);
    smartPlayRef.current = {
      active: false,
      index: 0,
      startTime: 0,
      isSeeking: false,
    };

    // Set source
    audio.src = `asset://localhost/${encodeURIComponent(metadata.filepath)}`;
    audio.load();

    const handleLoadedMetadata = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      } else if (metadata.duration) {
        setDuration(metadata.duration);
      }
      setIsLoaded(true);
    };

    const handleCanPlay = () => {
      setIsLoaded(true);

      // Auto-start Smart Play if enabled in profile settings
      const settings = settingsRef.current;
      if (settings.enabled && settings.timestamps.length > 0) {
        const firstTimestamp = settings.timestamps[0];

        // Set up Smart Play state
        smartPlayRef.current = {
          active: true,
          index: 0,
          startTime: firstTimestamp,
          isSeeking: true,
        };

        setSmartPlayActive(true);
        setCurrentSmartPlayIndex(0);

        // Seek to first timestamp and wait for seeking to complete
        const handleSeeked = () => {
          smartPlayRef.current.isSeeking = false;
          audio.removeEventListener("seeked", handleSeeked);
          // Ensure the displayed time updates after seek completes
          setCurrentTime(audio.currentTime);
        };

        audio.addEventListener("seeked", handleSeeked);
        audio.currentTime = firstTimestamp;
        // Immediately update the displayed time to match the seek position
        setCurrentTime(audio.currentTime);
      }

      audio.play().catch(console.error);
    };

    const handleDurationChange = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleEnded = () => setIsPlaying(false);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleError = (e: Event) => {
      console.error("Audio error:", e);
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("durationchange", handleDurationChange);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("durationchange", handleDurationChange);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [metadata, audioRef]);

  // High-performance animation frame loop for time updates and smart play
  // Only runs when audio is playing or smart play is active
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let lastUpdate = 0;
    const updateInterval = 100; // Increased from 50ms to 100ms for better performance
    let isRunning = true;
    let localFrameId: number | null = null;

    const tick = (timestamp: number) => {
      if (!isRunning) return;

      // Only update if audio is playing or smart play is active
      const sp = smartPlayRef.current;
      const isAudioPlaying = !audio.paused;
      const isSmartPlayActive = sp.active && !sp.isSeeking;

      if (!isAudioPlaying && !isSmartPlayActive) {
        // Continue loop but skip updates when audio is stopped and smart play is inactive
        localFrameId = requestAnimationFrame(tick);
        animationFrameRef.current = localFrameId;
        return;
      }

      if (timestamp - lastUpdate >= updateInterval) {
        lastUpdate = timestamp;
        if (isAudioPlaying) {
          setCurrentTime(audio.currentTime);
        }

        // Smart play logic - read from refs to avoid stale closures
        const settings = settingsRef.current;

        // Only run Smart Play logic if active, not seeking, and audio is playing
        if (sp.active && !sp.isSeeking && isAudioPlaying && settings.timestamps.length > 0) {
          const elapsed = audio.currentTime - sp.startTime;

          // Check if we've played for the configured duration at this timestamp
          if (elapsed >= settings.duration) {
            if (sp.index < settings.timestamps.length - 1) {
              // Move to next timestamp
              const nextIdx = sp.index + 1;
              const nextTime = settings.timestamps[nextIdx];

              sp.isSeeking = true;
              sp.index = nextIdx;
              sp.startTime = nextTime;
              setCurrentSmartPlayIndex(nextIdx);

              const handleSeeked = () => {
                sp.isSeeking = false;
                audio.removeEventListener("seeked", handleSeeked);
              };
              audio.addEventListener("seeked", handleSeeked);
              audio.currentTime = nextTime;
            } else {
              // Finished all clips - restart from first section if user presses space
              sp.index = 0;
              sp.startTime = settings.timestamps[0];
              sp.isSeeking = false;
              setCurrentSmartPlayIndex(0);
              audio.pause();
            }
          }
        }
      }

      localFrameId = requestAnimationFrame(tick);
      animationFrameRef.current = localFrameId;
    };

    localFrameId = requestAnimationFrame(tick);
    animationFrameRef.current = localFrameId;

    // Fallback interval ensures time updates even when requestAnimationFrame is throttled
    const fallbackInterval = setInterval(() => {
      if (!isRunning) return;
      setCurrentTime(audio.currentTime);
    }, 100);

    return () => {
      isRunning = false;
      if (localFrameId !== null) {
        cancelAnimationFrame(localFrameId);
      }
      animationFrameRef.current = null;
      clearInterval(fallbackInterval);
    };
  }, [audioRef]);

  const handleSeek = useCallback(
    (time: number) => {
      const audio = audioRef.current;
      if (!audio || !isLoaded) return;

      const seekTime = Math.max(0, Math.min(time, duration));

      try {
        audio.currentTime = seekTime;
        setCurrentTime(seekTime);

        if (!isPlaying) {
          audio.play().catch(console.error);
        }
      } catch (error) {
        console.error("Seek error:", error);
      }
    },
    [audioRef, isLoaded, duration, isPlaying]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(console.error);
    }
  }, [audioRef, isPlaying]);

  const handleSmartPlay = useCallback(() => {
    const audio = audioRef.current;
    // Read settings from the current profile (via ref for freshest value)
    const settings = settingsRef.current;

    if (!audio || settings.timestamps.length === 0) return;

    const firstTimestamp = settings.timestamps[0];

    // Set up runtime state in ref
    smartPlayRef.current = {
      active: true,
      index: 0,
      startTime: firstTimestamp,
      isSeeking: true,
    };

    // Update React state
    setSmartPlayActive(true);
    setCurrentSmartPlayIndex(0);

    // Handle seek completion
    const handleSeeked = () => {
      smartPlayRef.current.isSeeking = false;
      audio.removeEventListener("seeked", handleSeeked);
    };

    audio.addEventListener("seeked", handleSeeked);

    // Seek and play
    audio.currentTime = firstTimestamp;
    audio.play().catch(console.error);
  }, [audioRef]);

  const handleStopSmartPlay = useCallback(() => {
    smartPlayRef.current.active = false;
    smartPlayRef.current.isSeeking = false;
    setSmartPlayActive(false);
    setCurrentSmartPlayIndex(0);
    audioRef.current?.pause();
  }, [audioRef]);

  const handleSmartPlayToggle = useCallback(() => {
    if (smartPlayActive) {
      handleStopSmartPlay();
    } else {
      handleSmartPlay();
    }
  }, [smartPlayActive, handleStopSmartPlay, handleSmartPlay]);

  const handleReplay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    // Only restart Smart Play if it's active
    if (smartPlayActive) {
      handleSmartPlay();
    }
    // In normal mode, do nothing - user should use Smart Play
  }, [audioRef, smartPlayActive, handleSmartPlay]);

  // Smart Play navigation functions
  const handleSmartPlayNext = useCallback(() => {
    const audio = audioRef.current;
    const settings = settingsRef.current;
    const sp = smartPlayRef.current;

    if (!audio || !sp.active || settings.timestamps.length === 0) return;

    // Check if there's a next section
    if (sp.index < settings.timestamps.length - 1) {
      const nextIdx = sp.index + 1;
      const nextTime = settings.timestamps[nextIdx];

      // Update state
      sp.isSeeking = true;
      sp.index = nextIdx;
      sp.startTime = nextTime;
      setCurrentSmartPlayIndex(nextIdx);

      // Handle seek completion
      const handleSeeked = () => {
        sp.isSeeking = false;
        audio.removeEventListener("seeked", handleSeeked);
      };

      audio.addEventListener("seeked", handleSeeked);
      audio.currentTime = nextTime;

      // Ensure playback continues
      if (audio.paused) {
        audio.play().catch(console.error);
      }
    }
  }, [audioRef]);

  const handleSmartPlayPrev = useCallback(() => {
    const audio = audioRef.current;
    const settings = settingsRef.current;
    const sp = smartPlayRef.current;

    if (!audio || !sp.active || settings.timestamps.length === 0) return;

    // Check if there's a previous section
    if (sp.index > 0) {
      const prevIdx = sp.index - 1;
      const prevTime = settings.timestamps[prevIdx];

      // Update state
      sp.isSeeking = true;
      sp.index = prevIdx;
      sp.startTime = prevTime;
      setCurrentSmartPlayIndex(prevIdx);

      // Handle seek completion
      const handleSeeked = () => {
        sp.isSeeking = false;
        audio.removeEventListener("seeked", handleSeeked);
      };

      audio.addEventListener("seeked", handleSeeked);
      audio.currentTime = prevTime;

      // Ensure playback continues
      if (audio.paused) {
        audio.play().catch(console.error);
      }
    }
  }, [audioRef]);

  // Expose Smart Play controls to parent for keyboard shortcuts
  useEffect(() => {
    if (onSmartPlayStopReady) {
      onSmartPlayStopReady(handleStopSmartPlay);
    }
  }, [onSmartPlayStopReady, handleStopSmartPlay]);

  useEffect(() => {
    if (onSmartPlayNavigationReady) {
      onSmartPlayNavigationReady(handleSmartPlayNext, handleSmartPlayPrev);
    }
  }, [onSmartPlayNavigationReady, handleSmartPlayNext, handleSmartPlayPrev]);

  // Notify parent when Smart Play state changes
  useEffect(() => {
    if (onSmartPlayStateChange) {
      onSmartPlayStateChange(smartPlayActive);
    }
  }, [onSmartPlayStateChange, smartPlayActive]);

  const progress = totalTracks > 0 ? (currentTrack / totalTracks) * 100 : 0;

  return (
    <Card
      className="backdrop-blur-2xl border overflow-hidden"
      style={{
        backgroundColor: "var(--theme-bg-card)",
        borderColor: "var(--theme-border)",
      }}
    >
      <CardContent className="p-0">
        {/* Session Stats Header - Top row */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 py-3 border-b flex items-center justify-between gap-4"
          style={{
            backgroundColor: "rgba(255,255,255,0.02)",
            borderColor: "var(--theme-border)",
          }}
          role="region"
          aria-label="Session statistics"
        >
          {/* Left: Track Counter */}
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
              style={{
                background: `conic-gradient(var(--theme-primary) ${progress}%, rgba(255,255,255,0.06) ${progress}%)`,
              }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: "var(--theme-bg-card)" }}
              >
                <Disc3
                  className="w-4 h-4"
                  style={{ color: "var(--theme-primary)", opacity: 0.9 }}
                />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span
                  className="text-2xl font-bold tabular-nums"
                  style={{ color: "var(--theme-primary)" }}
                >
                  {currentTrack}
                </span>
                <span className="text-sm font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
                  / {totalTracks}
                </span>
              </div>
              <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
                {totalTracks - currentTrack} left
              </p>
            </div>
          </div>

          {/* Right: Quick Stats */}
          <div className="flex items-center gap-1.5">
            <div
              className="flex items-center gap-1 px-2 py-1 rounded-full"
              style={{ backgroundColor: "rgba(255,255,255,0.04)" }}
              role="status"
              aria-label={`Liked: ${stats.liked}`}
            >
              <span style={{ opacity: 0.5 }}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
              </span>
              <span
                className="text-xs font-semibold tabular-nums"
                style={{ color: "rgba(255,255,255,0.6)" }}
              >
                {stats.liked}
              </span>
            </div>
            <div
              className="flex items-center gap-1 px-2 py-1 rounded-full"
              style={{ backgroundColor: "rgba(255,255,255,0.04)" }}
              role="status"
              aria-label={`Deleted: ${stats.disliked}`}
            >
              <span style={{ opacity: 0.5 }}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 6h18" />
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                </svg>
              </span>
              <span
                className="text-xs font-semibold tabular-nums"
                style={{ color: "rgba(255,255,255,0.6)" }}
              >
                {stats.disliked}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Smart Play Status Bar - Clean, focused UI */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="px-4 py-3 border-b"
          style={{
            background: smartPlayActive
              ? "rgba(var(--theme-primary-rgb), 0.08)"
              : "rgba(255,255,255,0.02)",
            borderColor: smartPlayActive
              ? "rgba(var(--theme-primary-rgb), 0.2)"
              : "var(--theme-border)",
          }}
          role="status"
          aria-live="polite"
          aria-label={
            smartPlayActive
              ? `Smart Play active, clip ${currentSmartPlayIndex + 1} of ${
                  profileSmartPlay.timestamps.length
                }`
              : "Smart Play ready"
          }
        >
          <div className="flex items-center justify-between">
            {/* Left: Status indicator and label */}
            <div className="flex items-center gap-3">
              <div
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor: smartPlayActive
                    ? "var(--theme-primary)"
                    : "rgba(255,255,255,0.3)",
                }}
              />
              <div>
                <span
                  className="text-sm font-semibold"
                  style={{
                    color: smartPlayActive ? "var(--theme-primary)" : "rgba(255,255,255,0.5)",
                  }}
                >
                  {smartPlayActive ? "Smart Play Active" : "Smart Play"}
                </span>
                <span className="text-xs text-theme-muted ml-2">
                  {profileSmartPlay.duration}s × {profileSmartPlay.timestamps.length} sections
                </span>
              </div>
            </div>

            {/* Right: Progress indicator */}
            <div className="flex items-center gap-3">
              {smartPlayActive && (
                <>
                  {/* Visual progress dots */}
                  <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
                    {profileSmartPlay.timestamps.map((_, idx) => (
                      <div
                        key={idx}
                        className="w-1.5 h-1.5 rounded-full transition-colors"
                        style={{
                          backgroundColor:
                            idx <= currentSmartPlayIndex
                              ? "var(--theme-primary)"
                              : "rgba(255,255,255,0.15)",
                          opacity: idx <= currentSmartPlayIndex ? 0.9 : 0.3,
                        }}
                      />
                    ))}
                  </div>

                  {/* Current position text */}
                  <div
                    className="px-2.5 py-0.5 rounded text-xs font-medium tabular-nums"
                    style={{
                      backgroundColor: "rgba(255,255,255,0.08)",
                      color: "rgba(255,255,255,0.7)",
                    }}
                  >
                    {currentSmartPlayIndex + 1}/{profileSmartPlay.timestamps.length}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Subtle progress bar for Smart Play */}
          {smartPlayActive && (
            <div className="mt-2">
              <div
                className="h-0.5 rounded-full overflow-hidden"
                style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
              >
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: "var(--theme-primary)", opacity: 0.6 }}
                  initial={{ width: "0%" }}
                  animate={{
                    width: `${
                      ((currentSmartPlayIndex + 1) / profileSmartPlay.timestamps.length) * 100
                    }%`,
                  }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            </div>
          )}
        </motion.div>

        <div className="flex flex-col lg:flex-row h-full">
          {/* Artwork Section */}
          <div className="relative lg:w-[320px] xl:w-[400px] flex-shrink-0">
            <div
              className="aspect-square relative overflow-hidden cursor-pointer group"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              onClick={togglePlayPause}
              role="button"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {artworkUrl ? (
                <motion.img
                  initial={{ scale: 1.1, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  src={artworkUrl}
                  alt={`Album artwork for ${metadata.title}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3">
                  <motion.div
                    animate={isPlaying ? { rotate: 360 } : {}}
                    transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                  >
                    <Disc3 className="w-32 h-32 text-theme-muted opacity-20" />
                  </motion.div>
                  <p className="text-sm text-theme-muted opacity-50">No Artwork</p>
                </div>
              )}

              {/* Play/Pause overlay on hover */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-24 h-24 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: "var(--theme-primary)",
                  }}
                >
                  {isPlaying ? (
                    <Pause className="w-10 h-10 text-black" />
                  ) : (
                    <Play className="w-10 h-10 text-black ml-1" />
                  )}
                </motion.div>
              </div>

              {/* Playing indicator */}
              {isPlaying && (
                <motion.div
                  className="absolute bottom-4 left-4 flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md"
                  style={{ backgroundColor: "rgba(0,0,0,0.85)" }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <motion.div className="flex items-center gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <motion.div
                        key={i}
                        className="w-1 rounded-full"
                        style={{ backgroundColor: "var(--theme-primary)" }}
                        animate={{ height: [6, 20, 6] }}
                        transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                      />
                    ))}
                  </motion.div>
                  <span className="text-sm text-theme font-bold">NOW PLAYING</span>
                </motion.div>
              )}
            </div>
          </div>

          {/* Info Section */}
          <div className="flex-1 p-4 lg:p-6 flex flex-col justify-between">
            {/* Header */}
            <div className="space-y-2">
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-2xl lg:text-3xl font-black text-theme leading-tight line-clamp-2"
              >
                {metadata.title || "Unknown Title"}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="text-lg lg:text-xl font-semibold text-theme-secondary line-clamp-1"
              >
                {metadata.artist || "Unknown Artist"}
              </motion.p>

              {metadata.album && (
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-base text-theme-muted line-clamp-1"
                >
                  {metadata.album}
                </motion.p>
              )}
            </div>

            {/* Metadata Tags */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="flex flex-wrap gap-2 my-2"
            >
              <MetadataBadge
                icon={<Clock className="w-3.5 h-3.5" />}
                value={formatTime(duration)}
                large
              />
              {metadata.bpm && (
                <MetadataBadge
                  icon={<Zap className="w-3.5 h-3.5" />}
                  value={`${metadata.bpm} BPM`}
                  accent
                  large
                />
              )}
              {metadata.key && (
                <MetadataBadge
                  icon={<KeyRound className="w-3.5 h-3.5" />}
                  value={metadata.key}
                  accent
                  large
                />
              )}
              <MetadataBadge
                icon={<HardDrive className="w-3.5 h-3.5" />}
                value={formatFileSize(metadata.fileSize)}
              />
              <MetadataBadge icon={<Volume2 className="w-3.5 h-3.5" />} value={metadata.fileType} />
              {metadata.bitrate && metadata.bitrate > 0 && (
                <BitrateQualityBadge bitrate={Math.round(metadata.bitrate / 1000)} />
              )}
              {metadata.year && (
                <MetadataBadge
                  icon={<Calendar className="w-3.5 h-3.5" />}
                  value={metadata.year.toString()}
                />
              )}
              {metadata.genre && (
                <MetadataBadge
                  icon={<Tag className="w-3.5 h-3.5" />}
                  value={metadata.genre}
                  accent
                />
              )}
            </motion.div>

            {/* Seekable Progress */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <SeekableProgress
                currentTime={currentTime}
                duration={duration}
                onSeek={handleSeek}
                isPlaying={isPlaying}
                isLoaded={isLoaded}
                cuePoints={[]}
              />
            </motion.div>
          </div>
        </div>

        {/* Control Buttons Row */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="px-4 lg:px-6 pb-3 lg:pb-4 border-t"
          style={{ borderColor: "var(--theme-border-light)" }}
        >
          <TrackControls
            onDecision={onDecision}
            onReplay={handleReplay}
            onSmartPlayToggle={handleSmartPlayToggle}
            hasDestination={hasDestination}
            hasEditFolder={hasEditFolder}
            smartPlayActive={smartPlayActive}
            duration={duration}
          />
        </motion.div>
      </CardContent>
    </Card>
  );
}

interface MetadataBadgeProps {
  icon: React.ReactNode;
  value: string;
  accent?: boolean;
  large?: boolean;
}

function MetadataBadge({ icon, value, accent = false, large = false }: MetadataBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={`flex items-center gap-2 ${
        large ? "px-4 py-2 text-base" : "px-3 py-1.5 text-sm"
      } font-medium`}
      style={{
        backgroundColor: accent ? "rgba(var(--theme-primary-rgb), 0.1)" : "rgba(255,255,255,0.03)",
        color: accent ? "var(--theme-primary)" : "rgba(255,255,255,0.5)",
        borderColor: accent ? "rgba(var(--theme-primary-rgb), 0.2)" : "rgba(255,255,255,0.08)",
      }}
    >
      <span style={{ color: accent ? "var(--theme-primary)" : "rgba(255,255,255,0.4)" }}>
        {icon}
      </span>
      <span className={large ? "font-bold" : ""}>{value}</span>
    </Badge>
  );
}

// Bitrate quality badge - simplified, less colorful
function BitrateQualityBadge({ bitrate }: { bitrate: number }) {
  // Determine quality level based on bitrate
  const getQualityInfo = (kbps: number) => {
    if (kbps >= 320) return { label: "HQ", description: "High Quality" };
    if (kbps >= 256) return { label: "Good", description: "Good Quality" };
    if (kbps >= 192) return { label: "OK", description: "Acceptable" };
    if (kbps >= 128) return { label: "Low", description: "Low Quality" };
    return { label: "Poor", description: "Poor Quality" };
  };

  const quality = getQualityInfo(bitrate);

  return (
    <Badge
      variant="outline"
      className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
      style={{
        backgroundColor: "rgba(255,255,255,0.03)",
        color: "rgba(255,255,255,0.5)",
        borderColor: "rgba(255,255,255,0.08)",
      }}
      title={`${quality.description} - ${bitrate} kbps`}
    >
      <Music2 className="w-3.5 h-3.5" />
      <span className="font-bold">{bitrate}</span>
      <span className="text-xs opacity-70">kbps</span>
      <span
        className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-medium"
        style={{
          backgroundColor: "rgba(255,255,255,0.1)",
          color: "rgba(255,255,255,0.6)",
        }}
      >
        {quality.label}
      </span>
    </Badge>
  );
}

interface TrackControlsProps {
  onDecision: (decision: Decision) => void;
  onReplay: () => void;
  onSmartPlayToggle: () => void;
  hasDestination: boolean;
  hasEditFolder?: boolean;
  smartPlayActive: boolean;
  duration: number;
}

function TrackControls({
  onDecision,
  onReplay,
  onSmartPlayToggle,
  hasDestination,
  hasEditFolder = false,
  smartPlayActive,
  duration,
}: TrackControlsProps) {
  const {
    Heart,
    Trash2,
    SkipForward,
    RotateCcw,
    FolderInput,
    Play,
    Square,
    Pause,
  } = require("lucide-react");

  const Zap = require("lucide-react").Zap;

  return (
    <div className="pt-3 space-y-3">
      {/* Smart Play Control - Prominent Section with Clear Labeling */}
      <div className="pb-3 border-b space-y-3" style={{ borderColor: "var(--theme-border-light)" }}>
        {/* Smart Play Header Label */}
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4" style={{ color: "var(--theme-primary)", opacity: 0.8 }} />
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--theme-primary)", opacity: 0.8 }}
          >
            Smart Play Controls
          </span>
        </div>

        {/* Buttons Row */}
        <div className="flex items-center justify-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onSmartPlayToggle}
            className="relative flex items-center gap-3 px-6 py-3 rounded-xl text-base font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-opacity-50"
            style={{
              background: smartPlayActive ? "rgba(255,255,255,0.08)" : "var(--theme-primary)",
              color: smartPlayActive ? "rgba(255,255,255,0.9)" : "#000",
              border: smartPlayActive ? "1px solid rgba(255,255,255,0.12)" : "none",
            }}
            title={
              smartPlayActive
                ? "Stop Smart Play session"
                : "Start Smart Play - Preview track at key moments"
            }
            aria-label={smartPlayActive ? "Stop Smart Play" : "Start Smart Play preview"}
            aria-pressed={smartPlayActive}
          >
            {smartPlayActive ? (
              <>
                <Square className="w-4 h-4" />
                <span>Stop Smart Play</span>
              </>
            ) : (
              <>
                <Zap className="w-4 h-4" />
                <span>Start Smart Play</span>
              </>
            )}
          </motion.button>

          {/* Replay - Minimal secondary action */}
          <button
            onClick={onReplay}
            disabled={!smartPlayActive}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/5"
            style={{
              color: "rgba(255,255,255,0.5)",
              backgroundColor: "transparent",
            }}
            title={
              smartPlayActive
                ? "Restart Smart Play from first section (R)"
                : "Enable Smart Play to use Replay"
            }
            aria-label={
              smartPlayActive
                ? "Restart Smart Play from first section"
                : "Replay disabled - enable Smart Play"
            }
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Smart Play Keyboard Hint - Only show when active */}
        {smartPlayActive && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center justify-center gap-2 pt-1"
          >
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
              style={{ backgroundColor: "rgba(var(--theme-primary-rgb), 0.08)" }}
            >
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono font-semibold">
                SPACE
              </kbd>
              <span className="text-xs" style={{ color: "rgba(255,255,255,0.6)" }}>
                to pause/resume
              </span>
              <span className="text-xs opacity-50">•</span>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono font-semibold">
                ←
              </kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono font-semibold">
                →
              </kbd>
              <span className="text-xs" style={{ color: "rgba(255,255,255,0.6)" }}>
                to navigate sections
              </span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Track Decision Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {/* Action label */}
        <div className="w-full text-center mb-2">
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "rgba(255,255,255,0.4)" }}
          >
            Track Actions
          </span>
        </div>

        {/* PRIMARY: Move or Keep - Bold, clear call to action */}
        <CompactButton
          icon={
            hasDestination ? <FolderInput className="w-5 h-5" /> : <Heart className="w-5 h-5" />
          }
          label={hasDestination ? "Move" : "Keep"}
          onClick={() => onDecision("like")}
          variant="primary"
          shortcut="A"
          title={
            hasDestination
              ? "Move track to destination folder (A)"
              : "Keep track in current location (A)"
          }
        />

        {/* SECONDARY ACTIONS - Muted colors */}
        {hasEditFolder && (
          <CompactButton
            icon={<FolderInput className="w-4 h-4" />}
            label="Edit"
            onClick={() => onDecision("edit")}
            variant="muted"
            shortcut="E"
            title="Move track to edit folder for improvements (E)"
          />
        )}

        <CompactButton
          icon={<Trash2 className="w-4 h-4" />}
          label="Delete"
          onClick={() => onDecision("dislike")}
          variant="muted"
          shortcut="D"
          title="Move track to trash (D)"
        />

        <CompactButton
          icon={<SkipForward className="w-4 h-4" />}
          label="Skip"
          onClick={() => onDecision("skip")}
          variant="ghost"
          shortcut="S"
          title="Skip to next track (S)"
        />
      </div>
    </div>
  );
}

interface CompactButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  variant: "primary" | "success" | "secondary" | "danger" | "muted" | "ghost";
  shortcut?: string;
  title?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

function CompactButton({
  icon,
  label,
  onClick,
  variant,
  shortcut,
  title,
  ariaLabel,
  disabled = false,
}: CompactButtonProps) {
  const getVariantStyles = () => {
    if (disabled) {
      return {
        background: "rgba(255,255,255,0.03)",
        color: "rgba(255,255,255,0.3)",
        border: "1px solid rgba(255,255,255,0.05)",
        cursor: "not-allowed",
        opacity: 0.5,
      };
    }

    switch (variant) {
      case "primary":
        return {
          background: "var(--theme-primary)",
          color: "#000",
        };
      case "success":
        return {
          background: "var(--theme-success)",
          color: "#000",
        };
      case "secondary":
        return {
          background: "var(--theme-secondary)",
          color: "#fff",
        };
      case "danger":
        return {
          background: "rgba(255,255,255,0.06)",
          color: "rgba(255,255,255,0.7)",
          border: "1px solid rgba(255,255,255,0.1)",
        };
      case "muted":
        return {
          background: "rgba(255,255,255,0.04)",
          color: "rgba(255,255,255,0.6)",
          border: "1px solid rgba(255,255,255,0.08)",
        };
      case "ghost":
        return {
          background: "transparent",
          color: "rgba(255,255,255,0.4)",
          border: "1px solid transparent",
        };
    }
  };

  const buttonStyles = getVariantStyles();
  const isPrimary = variant === "primary";

  return (
    <motion.button
      whileHover={disabled ? {} : { scale: isPrimary ? 1.03 : 1.02 }}
      whileTap={disabled ? {} : { scale: 0.98 }}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`relative flex items-center gap-2 rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-opacity-50 ${
        isPrimary ? "px-5 py-2.5 font-semibold" : "px-4 py-2 font-medium"
      }`}
      style={buttonStyles}
      title={title}
      aria-label={ariaLabel || (shortcut ? `${label} (${shortcut})` : label)}
      aria-disabled={disabled}
    >
      {icon}
      <span>{label}</span>
      {shortcut && (
        <kbd
          className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-mono"
          style={{
            backgroundColor: isPrimary ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.08)",
            color: isPrimary ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.5)",
          }}
          aria-hidden="true"
        >
          {shortcut}
        </kbd>
      )}
    </motion.button>
  );
}
