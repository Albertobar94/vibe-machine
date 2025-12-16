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
        };

        audio.addEventListener("seeked", handleSeeked);
        audio.currentTime = firstTimestamp;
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
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let lastUpdate = 0;
    const updateInterval = 50; // Update every 50ms for responsive smart play

    const tick = (timestamp: number) => {
      if (timestamp - lastUpdate >= updateInterval) {
        lastUpdate = timestamp;

        // Always update current time for UI
        setCurrentTime(audio.currentTime);

        // Smart play logic - read from refs to avoid stale closures
        const sp = smartPlayRef.current;
        const settings = settingsRef.current;

        // Only run Smart Play logic if not currently seeking
        if (sp.active && !sp.isSeeking && settings.timestamps.length > 0) {
          const elapsed = audio.currentTime - sp.startTime;

          // Check if we've played for the configured duration at this timestamp
          if (elapsed >= settings.duration) {
            if (sp.index < settings.timestamps.length - 1) {
              // Move to next timestamp
              const nextIdx = sp.index + 1;
              const nextTime = settings.timestamps[nextIdx];

              // Set seeking flag
              sp.isSeeking = true;
              sp.index = nextIdx;
              sp.startTime = nextTime;

              // Update React state
              setCurrentSmartPlayIndex(nextIdx);

              // Handle seek completion
              const handleSeeked = () => {
                sp.isSeeking = false;
                audio.removeEventListener("seeked", handleSeeked);
              };

              audio.addEventListener("seeked", handleSeeked);

              // Perform the seek
              audio.currentTime = nextTime;
            } else {
              // Finished all clips - stop smart play
              sp.active = false;
              sp.isSeeking = false;
              setSmartPlayActive(false);
              setCurrentSmartPlayIndex(0);
              audio.pause();
            }
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(tick);
    };

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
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

  return (
    <Card
      className="backdrop-blur-2xl border overflow-hidden"
      style={{
        backgroundColor: "var(--theme-bg-card)",
        borderColor: "var(--theme-border)",
      }}
    >
      <CardContent className="p-0">
        {/* Smart Play Status Bar - Prominent UI */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 py-3 border-b"
          style={{
            background: smartPlayActive
              ? "linear-gradient(135deg, rgba(var(--theme-primary-rgb), 0.2) 0%, rgba(var(--theme-primary-rgb), 0.1) 100%)"
              : "linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)",
            borderColor: smartPlayActive
              ? "rgba(var(--theme-primary-rgb), 0.3)"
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
              <motion.div
                className="relative"
                animate={smartPlayActive ? { scale: [1, 1.2, 1] } : {}}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <div
                  className="w-3 h-3 rounded-full"
                  style={{
                    backgroundColor: smartPlayActive
                      ? "var(--theme-primary)"
                      : "rgba(128,128,128,0.4)",
                    boxShadow: smartPlayActive
                      ? "0 0 12px rgba(var(--theme-primary-rgb), 0.6)"
                      : "none",
                  }}
                />
                {smartPlayActive && (
                  <motion.div
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: "var(--theme-primary)" }}
                    animate={{ scale: [1, 2], opacity: [0.6, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                )}
              </motion.div>
              <div>
                <span
                  className="text-sm font-bold"
                  style={{
                    color: smartPlayActive ? "var(--theme-primary)" : "rgba(255, 165, 0, 0.8)",
                  }}
                >
                  {smartPlayActive ? "⚡ SMART PLAY ACTIVE" : "⚠️ SMART PLAY INACTIVE"}
                </span>
                <span className="text-xs text-theme-muted ml-2">
                  {profileSmartPlay.duration}s × {profileSmartPlay.timestamps.length} points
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
                      <motion.div
                        key={idx}
                        className="w-2 h-2 rounded-full transition-colors"
                        style={{
                          backgroundColor:
                            idx < currentSmartPlayIndex
                              ? "var(--theme-primary)"
                              : idx === currentSmartPlayIndex
                              ? "var(--theme-primary)"
                              : "rgba(255,255,255,0.2)",
                          opacity: idx <= currentSmartPlayIndex ? 1 : 0.4,
                        }}
                        animate={idx === currentSmartPlayIndex ? { scale: [1, 1.3, 1] } : {}}
                        transition={{ duration: 0.8, repeat: Infinity }}
                      />
                    ))}
                  </div>

                  {/* Current position badge */}
                  <motion.div
                    className="px-3 py-1 rounded-full text-sm font-bold"
                    style={{
                      backgroundColor: "var(--theme-primary)",
                      color: "#000",
                    }}
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                  >
                    {currentSmartPlayIndex + 1} / {profileSmartPlay.timestamps.length}
                  </motion.div>
                </>
              )}

              {!smartPlayActive && (
                <div
                  className="px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    backgroundColor: "rgba(var(--theme-primary-rgb), 0.15)",
                    color: "var(--theme-primary)",
                  }}
                >
                  Auto-Preview
                </div>
              )}
            </div>
          </div>

          {/* Progress bar for Smart Play */}
          {smartPlayActive && (
            <div className="mt-2">
              <div
                className="h-1 rounded-full overflow-hidden"
                style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
              >
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: "var(--theme-primary)" }}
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
        backgroundColor: accent ? "rgba(var(--theme-primary-rgb), 0.15)" : "rgba(255,255,255,0.05)",
        color: accent ? "var(--theme-primary)" : "var(--theme-text-muted)",
        borderColor: accent ? "rgba(var(--theme-primary-rgb), 0.3)" : "var(--theme-border)",
      }}
    >
      <span style={{ color: accent ? "var(--theme-primary)" : "var(--theme-text-muted)" }}>
        {icon}
      </span>
      <span className={large ? "font-bold" : ""}>{value}</span>
    </Badge>
  );
}

// Bitrate quality badge with visual quality indicator
function BitrateQualityBadge({ bitrate }: { bitrate: number }) {
  // Determine quality level based on bitrate
  const getQualityInfo = (kbps: number) => {
    if (kbps >= 320) return { label: "HQ", color: "#22c55e", description: "High Quality" };
    if (kbps >= 256) return { label: "Good", color: "#84cc16", description: "Good Quality" };
    if (kbps >= 192) return { label: "OK", color: "#eab308", description: "Acceptable" };
    if (kbps >= 128) return { label: "Low", color: "#f97316", description: "Low Quality" };
    return { label: "Poor", color: "#ef4444", description: "Poor Quality" };
  };

  const quality = getQualityInfo(bitrate);

  return (
    <Badge
      variant="outline"
      className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
      style={{
        backgroundColor: `${quality.color}20`,
        color: quality.color,
        borderColor: `${quality.color}50`,
      }}
      title={`${quality.description} - ${bitrate} kbps`}
    >
      <Music2 className="w-3.5 h-3.5" />
      <span className="font-bold">{bitrate}</span>
      <span className="text-xs opacity-80">kbps</span>
      <span
        className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
        style={{
          backgroundColor: quality.color,
          color: "#000",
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
      {/* Smart Play Control - Prominent Section */}
      <div
        className="flex items-center justify-center gap-2 pb-3 border-b"
        style={{ borderColor: "var(--theme-border-light)" }}
      >
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onSmartPlayToggle}
          className="relative flex items-center gap-3 px-6 py-3 rounded-xl text-base font-bold transition-all focus:outline-none focus:ring-2 focus:ring-opacity-50"
          style={{
            background: smartPlayActive
              ? "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
              : "linear-gradient(135deg, var(--theme-primary) 0%, rgba(var(--theme-primary-rgb), 0.8) 100%)",
            color: smartPlayActive ? "#fff" : "#000",
          }}
          title={
            smartPlayActive ? "Stop Smart Play" : "Start Smart Play - Preview track at key moments"
          }
          aria-label={smartPlayActive ? "Stop Smart Play" : "Start Smart Play preview"}
          aria-pressed={smartPlayActive}
        >
          {smartPlayActive ? (
            <>
              <Square className="w-5 h-5" />
              <span>Stop Smart Play</span>
            </>
          ) : (
            <>
              <Zap className="w-5 h-5" />
              <span>Smart Play</span>
            </>
          )}

          {/* Active indicator pulse */}
          {smartPlayActive && (
            <motion.div
              className="absolute -top-1 -right-1 w-3 h-3 rounded-full"
              style={{ backgroundColor: "#fbbf24" }}
              animate={{ scale: [1, 1.2, 1], opacity: [1, 0.6, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          )}
        </motion.button>

        {/* Replay - Secondary action */}
        <CompactButton
          icon={<RotateCcw className="w-4 h-4" />}
          label="Replay"
          onClick={onReplay}
          variant="ghost"
          title={
            smartPlayActive
              ? "Restart Smart Play from first section (R)"
              : "Enable Smart Play to use Replay"
          }
          ariaLabel={
            smartPlayActive
              ? "Restart Smart Play from first section"
              : "Replay disabled - enable Smart Play"
          }
          disabled={!smartPlayActive}
        />
      </div>

      {/* Playback & Track Decision Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {/* Play/Pause hint */}
        <div className="w-full text-center mb-2">
          <span className="text-xs text-theme-muted">
            Press{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono">SPACE</kbd> to
            pause/play or stop Smart Play
          </span>
        </div>

        {/* Move or Keep */}
        <CompactButton
          icon={
            hasDestination ? <FolderInput className="w-4 h-4" /> : <Heart className="w-4 h-4" />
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

        {/* Edit - Only shown if edit folder is enabled */}
        {hasEditFolder && (
          <>
            {/* Divider */}
            <div
              className="w-px h-8 mx-1"
              style={{ backgroundColor: "rgba(255,255,255,0.15)" }}
              aria-hidden="true"
            />

            <CompactButton
              icon={<FolderInput className="w-4 h-4" />}
              label="Edit"
              onClick={() => onDecision("edit")}
              variant="secondary"
              shortcut="E"
              title="Move track to edit folder for improvements (E)"
            />
          </>
        )}

        {/* Divider */}
        <div
          className="w-px h-8 mx-1"
          style={{ backgroundColor: "rgba(255,255,255,0.15)" }}
          aria-hidden="true"
        />

        {/* Delete */}
        <CompactButton
          icon={<Trash2 className="w-4 h-4" />}
          label="Delete"
          onClick={() => onDecision("dislike")}
          variant="danger"
          shortcut="D"
        />

        {/* Skip */}
        <CompactButton
          icon={<SkipForward className="w-4 h-4" />}
          label="Skip"
          onClick={() => onDecision("skip")}
          variant="ghost"
          shortcut="S"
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
          background: "var(--theme-danger)",
          color: "#fff",
        };
      case "muted":
        return {
          background: "rgba(255,255,255,0.1)",
          color: "rgba(255,255,255,0.8)",
          border: "1px solid rgba(255,255,255,0.15)",
        };
      case "ghost":
        return {
          background: "rgba(255,255,255,0.05)",
          color: "rgba(255,255,255,0.6)",
          border: "1px solid rgba(255,255,255,0.08)",
        };
    }
  };

  const buttonStyles = getVariantStyles();

  return (
    <motion.button
      whileHover={disabled ? {} : { scale: 1.05 }}
      whileTap={disabled ? {} : { scale: 0.95 }}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className="relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all focus:outline-none focus:ring-2 focus:ring-opacity-50"
      style={buttonStyles}
      title={title}
      aria-label={ariaLabel || (shortcut ? `${label} (${shortcut})` : label)}
      aria-disabled={disabled}
    >
      {icon}
      <span className="font-semibold">{label}</span>
      {shortcut && (
        <kbd
          className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold"
          style={{
            backgroundColor: "rgba(0,0,0,0.3)",
            color: "rgba(255,255,255,0.9)",
          }}
          aria-hidden="true"
        >
          {shortcut}
        </kbd>
      )}
    </motion.button>
  );
}
