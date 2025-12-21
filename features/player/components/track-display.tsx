"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
  currentTrack?: number;
  totalTracks?: number;
  stats?: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  };
}

const defaultSmartPlay: SmartPlaySettings = {
  enabled: true,
  duration: 8,
  timestamps: [45, 90, 180, 270],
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
  const profileSmartPlay = profile.smartPlay || defaultSmartPlay;

  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [artworkLoading, setArtworkLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [smartPlayActive, setSmartPlayActive] = useState(false);
  const [currentSmartPlayIndex, setCurrentSmartPlayIndex] = useState(0);

  const smartPlayRef = useRef({
    active: false,
    index: 0,
    startTime: 0,
    isSeeking: false,
  });
  const animationFrameRef = useRef<number | null>(null);
  const settingsRef = useRef(profileSmartPlay);
  settingsRef.current = profileSmartPlay;

  useEffect(() => {
    const loadArtwork = async () => {
      try {
        setArtworkUrl(null);
        setArtworkLoading(true);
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
      } finally {
        setArtworkLoading(false);
      }
    };
    loadArtwork();
  }, [metadata, onArtworkChange]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !metadata.filepath) return;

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
      const settings = settingsRef.current;
      if (settings.enabled && settings.timestamps.length > 0) {
        const firstTimestamp = settings.timestamps[0];
        smartPlayRef.current = {
          active: true,
          index: 0,
          startTime: firstTimestamp,
          isSeeking: true,
        };
        setSmartPlayActive(true);
        setCurrentSmartPlayIndex(0);
        const handleSeeked = () => {
          smartPlayRef.current.isSeeking = false;
          audio.removeEventListener("seeked", handleSeeked);
          setCurrentTime(audio.currentTime);
        };
        audio.addEventListener("seeked", handleSeeked);
        audio.currentTime = firstTimestamp;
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

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let lastUpdate = 0;
    const updateInterval = 100;
    let isRunning = true;
    let localFrameId: number | null = null;

    const tick = (timestamp: number) => {
      if (!isRunning) return;
      const sp = smartPlayRef.current;
      const isAudioPlaying = !audio.paused;
      const isSmartPlayActive = sp.active && !sp.isSeeking;

      if (!isAudioPlaying && !isSmartPlayActive) {
        localFrameId = requestAnimationFrame(tick);
        animationFrameRef.current = localFrameId;
        return;
      }

      if (timestamp - lastUpdate >= updateInterval) {
        lastUpdate = timestamp;
        if (isAudioPlaying) {
          setCurrentTime(audio.currentTime);
        }
        const settings = settingsRef.current;
        if (sp.active && !sp.isSeeking && isAudioPlaying && settings.timestamps.length > 0) {
          const elapsed = audio.currentTime - sp.startTime;
          if (elapsed >= settings.duration) {
            if (sp.index < settings.timestamps.length - 1) {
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
    const settings = settingsRef.current;
    if (!audio || settings.timestamps.length === 0) return;
    const firstTimestamp = settings.timestamps[0];
    smartPlayRef.current = {
      active: true,
      index: 0,
      startTime: firstTimestamp,
      isSeeking: true,
    };
    setSmartPlayActive(true);
    setCurrentSmartPlayIndex(0);
    const handleSeeked = () => {
      smartPlayRef.current.isSeeking = false;
      audio.removeEventListener("seeked", handleSeeked);
    };
    audio.addEventListener("seeked", handleSeeked);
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
    if (smartPlayActive) {
      handleSmartPlay();
    }
  }, [audioRef, smartPlayActive, handleSmartPlay]);

  const handleSmartPlayNext = useCallback(() => {
    const audio = audioRef.current;
    const settings = settingsRef.current;
    const sp = smartPlayRef.current;
    if (!audio || !sp.active || settings.timestamps.length === 0) return;
    if (sp.index < settings.timestamps.length - 1) {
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
    if (sp.index > 0) {
      const prevIdx = sp.index - 1;
      const prevTime = settings.timestamps[prevIdx];
      sp.isSeeking = true;
      sp.index = prevIdx;
      sp.startTime = prevTime;
      setCurrentSmartPlayIndex(prevIdx);
      const handleSeeked = () => {
        sp.isSeeking = false;
        audio.removeEventListener("seeked", handleSeeked);
      };
      audio.addEventListener("seeked", handleSeeked);
      audio.currentTime = prevTime;
      if (audio.paused) {
        audio.play().catch(console.error);
      }
    }
  }, [audioRef]);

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

  useEffect(() => {
    if (onSmartPlayStateChange) {
      onSmartPlayStateChange(smartPlayActive);
    }
  }, [onSmartPlayStateChange, smartPlayActive]);

  const progress = totalTracks > 0 ? (currentTrack / totalTracks) * 100 : 0;

  return (
    <Card className="backdrop-blur-2xl border overflow-hidden bg-theme-card border-theme">
      <CardContent className="p-0">
        {/* Session Stats Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 py-3 border-b flex items-center justify-between gap-4 bg-white/5 border-theme"
          role="region"
          aria-label="Session statistics"
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
              style={{
                background: `conic-gradient(var(--theme-primary) ${progress}%, rgba(255,255,255,0.06) ${progress}%)`,
              }}
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center bg-theme-card">
                <Disc3 className="w-4 h-4 text-theme-primary opacity-90" />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold tabular-nums text-theme-primary">
                  {currentTrack}
                </span>
                <span className="text-sm font-medium text-white/40">/ {totalTracks}</span>
              </div>
              <p className="text-xs text-white/40">{totalTracks - currentTrack} left</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <div
              className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/5"
              role="status"
              aria-label={`Liked: ${stats.liked}`}
            >
              <span className="opacity-50">
                <Heart className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-semibold tabular-nums text-white/60">{stats.liked}</span>
            </div>
            <div
              className="flex items-center gap-1 px-2 py-1 rounded-full bg-white/5"
              role="status"
              aria-label={`Deleted: ${stats.disliked}`}
            >
              <span className="opacity-50">
                <Trash2 className="w-3.5 h-3.5" />
              </span>
              <span className="text-xs font-semibold tabular-nums text-white/60">{stats.disliked}</span>
            </div>
          </div>
        </motion.div>

        {/* Smart Play Status Bar */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`px-4 py-3 border-b ${
            smartPlayActive
              ? "bg-theme-primary-8 border-theme-primary-20"
              : "bg-white/5 border-theme"
          }`}
          role="status"
          aria-live="polite"
          aria-label={
            smartPlayActive
              ? `Smart Play active, clip ${currentSmartPlayIndex + 1} of ${profileSmartPlay.timestamps.length}`
              : "Smart Play ready"
          }
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-2 h-2 rounded-full ${
                  smartPlayActive ? "bg-theme-primary-solid" : "bg-white/30"
                }`}
              />
              <div>
                <span
                  className={`text-sm font-semibold ${
                    smartPlayActive ? "text-theme-primary" : "text-white/50"
                  }`}
                >
                  {smartPlayActive ? "Smart Play Active" : "Smart Play"}
                </span>
                <span className="text-xs text-theme-muted ml-2">
                  {profileSmartPlay.duration}s × {profileSmartPlay.timestamps.length} sections
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {smartPlayActive && (
                <>
                  <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
                    {profileSmartPlay.timestamps.map((_, idx) => (
                      <div
                        key={idx}
                        className={`w-1.5 h-1.5 rounded-full transition-colors ${
                          idx <= currentSmartPlayIndex
                            ? "bg-theme-primary-solid opacity-90"
                            : "bg-white/15 opacity-30"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="px-2.5 py-0.5 rounded text-xs font-medium tabular-nums bg-white/10 text-white/70">
                    {currentSmartPlayIndex + 1}/{profileSmartPlay.timestamps.length}
                  </div>
                </>
              )}
            </div>
          </div>
          {smartPlayActive && (
            <div className="mt-2">
              <div className="h-0.5 rounded-full overflow-hidden bg-white/5">
                <motion.div
                  className="h-full rounded-full bg-theme-primary-solid opacity-60"
                  initial={{ width: "0%" }}
                  animate={{
                    width: `${((currentSmartPlayIndex + 1) / profileSmartPlay.timestamps.length) * 100}%`,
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
              className="aspect-square relative overflow-hidden cursor-pointer group bg-black/50"
              onClick={togglePlayPause}
              role="button"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {artworkLoading ? (
                <Skeleton className="w-full h-full" />
              ) : artworkUrl ? (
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
                    style={{ willChange: isPlaying ? "transform" : "auto" }}
                    animate={isPlaying ? { rotate: 360 } : {}}
                    transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                  >
                    <Disc3 className="w-32 h-32 text-theme-muted opacity-20" />
                  </motion.div>
                  <p className="text-sm text-theme-muted opacity-50">No Artwork</p>
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-24 h-24 rounded-full flex items-center justify-center bg-theme-primary-solid"
                >
                  {isPlaying ? (
                    <Pause className="w-10 h-10 text-black" />
                  ) : (
                    <Play className="w-10 h-10 text-black ml-1" />
                  )}
                </motion.div>
              </div>
              {isPlaying && (
                <motion.div
                  className="absolute bottom-4 left-4 flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md bg-black/85"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <motion.div className="flex items-end gap-1 h-5">
                    {[1, 2, 3, 4].map((i) => (
                      <motion.div
                        key={i}
                        className="w-1 h-5 rounded-full bg-theme-primary-solid origin-bottom"
                        style={{ willChange: "transform" }}
                        animate={{ scaleY: [0.3, 1, 0.3] }}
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
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="flex flex-wrap gap-2 my-2"
            >
              <MetadataBadge icon={<Clock className="w-3.5 h-3.5" />} value={formatTime(duration)} large />
              {metadata.bpm && (
                <MetadataBadge icon={<Zap className="w-3.5 h-3.5" />} value={`${metadata.bpm} BPM`} accent large />
              )}
              {metadata.key && (
                <MetadataBadge icon={<KeyRound className="w-3.5 h-3.5" />} value={metadata.key} accent large />
              )}
              <MetadataBadge icon={<HardDrive className="w-3.5 h-3.5" />} value={formatFileSize(metadata.fileSize)} />
              <MetadataBadge icon={<Volume2 className="w-3.5 h-3.5" />} value={metadata.fileType} />
              {metadata.bitrate && metadata.bitrate > 0 && (
                <BitrateQualityBadge bitrate={Math.round(metadata.bitrate / 1000)} />
              )}
              {metadata.year && (
                <MetadataBadge icon={<Calendar className="w-3.5 h-3.5" />} value={metadata.year.toString()} />
              )}
              {metadata.genre && (
                <MetadataBadge icon={<Tag className="w-3.5 h-3.5" />} value={metadata.genre} accent />
              )}
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
              <SeekableProgress
                currentTime={currentTime}
                duration={duration}
                onSeek={handleSeek}
                isPlaying={isPlaying}
                isLoaded={isLoaded}
              />
            </motion.div>
          </div>
        </div>

        {/* Control Buttons Row */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="px-4 lg:px-6 pb-3 lg:pb-4 border-t border-theme-light"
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
      className={`flex items-center gap-2 ${large ? "px-4 py-2 text-base" : "px-3 py-1.5 text-sm"} font-medium ${
        accent
          ? "bg-theme-primary-10 text-theme-primary border-theme-primary-20"
          : "bg-white/5 text-white/50 border-white/10"
      }`}
    >
      <span className={accent ? "text-theme-primary" : "text-white/40"}>{icon}</span>
      <span className={large ? "font-bold" : ""}>{value}</span>
    </Badge>
  );
}

function BitrateQualityBadge({ bitrate }: { bitrate: number }) {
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
      className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium bg-white/5 text-white/50 border-white/10"
      title={`${quality.description} - ${bitrate} kbps`}
    >
      <Music2 className="w-3.5 h-3.5" />
      <span className="font-bold">{bitrate}</span>
      <span className="text-xs opacity-70">kbps</span>
      <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-white/10 text-white/60">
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
}: TrackControlsProps) {
  return (
    <div className="pt-3 space-y-3">
      {/* Smart Play Control */}
      <div className="pb-3 border-b border-theme-light space-y-3">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-theme-primary opacity-80" />
          <span className="text-xs font-semibold uppercase tracking-wider text-theme-primary opacity-80">
            Smart Play Controls
          </span>
        </div>
        <div className="flex items-center justify-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onSmartPlayToggle}
            className={`relative flex items-center gap-3 px-6 py-3 rounded-xl text-base font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-opacity-50 ${
              smartPlayActive
                ? "bg-white/10 text-white/90 border border-white/10"
                : "bg-theme-primary-solid text-black"
            }`}
            title={smartPlayActive ? "Stop Smart Play session" : "Start Smart Play - Preview track at key moments"}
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
          <button
            onClick={onReplay}
            disabled={!smartPlayActive}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:bg-white/5 text-white/50 bg-transparent"
            title={smartPlayActive ? "Restart Smart Play from first section (R)" : "Enable Smart Play to use Replay"}
            aria-label={smartPlayActive ? "Restart Smart Play from first section" : "Replay disabled - enable Smart Play"}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
        {smartPlayActive && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center justify-center gap-2 pt-1"
          >
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-theme-primary-8">
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono font-semibold">SPACE</kbd>
              <span className="text-xs text-white/60">to pause/resume</span>
              <span className="text-xs opacity-50">•</span>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono font-semibold">←</kbd>
              <kbd className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-mono font-semibold">→</kbd>
              <span className="text-xs text-white/60">to navigate sections</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Track Decision Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="w-full text-center mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-white/40">Track Actions</span>
        </div>
        <CompactButton
          icon={hasDestination ? <FolderInput className="w-5 h-5" /> : <Heart className="w-5 h-5" />}
          label={hasDestination ? "Move" : "Keep"}
          onClick={() => onDecision("like")}
          variant="primary"
          shortcut="A"
          title={hasDestination ? "Move track to destination folder (A)" : "Keep track in current location (A)"}
        />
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
  const isPrimary = variant === "primary";

  const variantClasses = {
    primary: "bg-theme-primary-solid text-black",
    success: "bg-theme-success-solid text-black",
    secondary: "bg-theme-secondary-solid text-white",
    danger: "bg-white/5 text-white/70 border border-white/10",
    muted: "bg-white/5 text-white/60 border border-white/10",
    ghost: "bg-transparent text-white/40 border border-transparent",
  };

  return (
    <motion.button
      whileHover={disabled ? {} : { scale: isPrimary ? 1.03 : 1.02 }}
      whileTap={disabled ? {} : { scale: 0.98 }}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`relative flex items-center gap-2 rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-opacity-50 ${
        isPrimary ? "px-5 py-2.5 font-semibold" : "px-4 py-2 font-medium"
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""} ${variantClasses[variant]}`}
      title={title}
      aria-label={ariaLabel || (shortcut ? `${label} (${shortcut})` : label)}
      aria-disabled={disabled}
    >
      {icon}
      <span>{label}</span>
      {shortcut && (
        <kbd
          className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-mono ${
            isPrimary ? "bg-black/20 text-white/90" : "bg-white/10 text-white/50"
          }`}
          aria-hidden="true"
        >
          {shortcut}
        </kbd>
      )}
    </motion.button>
  );
}
