"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Disc3, Clock, HardDrive, Tag, Zap, KeyRound, Volume2, Play, Pause, Image } from "lucide-react";
import { formatTime, formatFileSize } from "@/lib/utils";
import { getArtwork, type TrackMetadata } from "@/lib/tauri";
import { analyzeAudio, type CuePoint, type WaveformData } from "@/lib/audio-analyzer";
import { motion } from "framer-motion";
import { SeekableProgress } from "./seekable-progress";
import { CuePointsBar } from "./cue-points";

interface TrackDisplayProps {
  metadata: TrackMetadata;
  audioRef: React.RefObject<HTMLAudioElement>;
}

export function TrackDisplay({ metadata, audioRef }: TrackDisplayProps) {
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [waveformData, setWaveformData] = useState<WaveformData | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Load artwork
  useEffect(() => {
    const loadArtwork = async () => {
      try {
        setArtworkUrl(null);
        if (metadata.hasArtwork) {
          const artwork = await getArtwork(metadata.filepath);
          if (artwork) {
            setArtworkUrl(`data:image/jpeg;base64,${artwork}`);
          }
        }
      } catch (error) {
        console.error("Error loading artwork:", error);
      }
    };
    loadArtwork();
  }, [metadata]);

  // Setup audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !metadata.filepath) return;

    // Reset state
    setCurrentTime(0);
    setDuration(metadata.duration || 0);
    setIsLoaded(false);
    setIsPlaying(false);
    setWaveformData(null);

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
      
      // Analyze audio for waveform and cue points after loading
      analyzeForWaveform();
    };

    const handleCanPlay = () => {
      setIsLoaded(true);
      audio.play().catch(console.error);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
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
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("durationchange", handleDurationChange);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("durationchange", handleDurationChange);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("error", handleError);
    };
  }, [metadata, audioRef]);

  const analyzeForWaveform = async () => {
    if (!audioRef.current) return;
    
    setIsAnalyzing(true);
    try {
      const data = await analyzeAudio(audioRef.current);
      if (data) {
        setWaveformData(data);
      }
    } catch (error) {
      console.error("Analysis error:", error);
    }
    setIsAnalyzing(false);
  };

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

  return (
    <Card
      className="backdrop-blur-2xl border shadow-2xl overflow-hidden"
      style={{
        backgroundColor: "var(--theme-bg-card)",
        borderColor: "var(--theme-border)",
      }}
    >
      <CardContent className="p-0">
        <div className="flex flex-col lg:flex-row">
          {/* Artwork Section */}
          <div className="relative lg:w-[400px] flex-shrink-0">
            <div
              className="aspect-square relative overflow-hidden cursor-pointer group"
              style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
              onClick={togglePlayPause}
              role="button"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {artworkUrl ? (
                <>
                  <motion.img
                    initial={{ scale: 1.1, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    src={artworkUrl}
                    alt={`Album artwork for ${metadata.title}`}
                    className="w-full h-full object-cover"
                  />
                  {/* Artwork indicator badge */}
                  <div
                    className="absolute top-4 right-4 px-2 py-1 rounded-lg flex items-center gap-1 text-xs font-medium"
                    style={{
                      backgroundColor: "rgba(var(--theme-primary-rgb), 0.9)",
                      color: "#000",
                    }}
                  >
                    <Image className="w-3 h-3" />
                    Artwork
                  </div>
                </>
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
                  className="w-24 h-24 rounded-full flex items-center justify-center shadow-2xl"
                  style={{
                    backgroundColor: "var(--theme-primary)",
                    boxShadow: "0 0 40px rgba(var(--theme-primary-rgb), 0.5)",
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
          <div className="flex-1 p-6 lg:p-8 flex flex-col justify-between min-h-[320px] lg:min-h-[400px]">
            {/* Header */}
            <div className="space-y-3">
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-3xl lg:text-4xl font-black text-theme leading-tight line-clamp-2"
              >
                {metadata.title || "Unknown Title"}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="text-xl lg:text-2xl font-semibold text-theme-secondary line-clamp-1"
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
              className="flex flex-wrap gap-2 my-4"
            >
              <MetadataBadge icon={<Clock className="w-3.5 h-3.5" />} value={formatTime(duration)} />
              <MetadataBadge icon={<HardDrive className="w-3.5 h-3.5" />} value={formatFileSize(metadata.fileSize)} />
              {metadata.genre && (
                <MetadataBadge icon={<Tag className="w-3.5 h-3.5" />} value={metadata.genre} accent />
              )}
              {metadata.bpm && (
                <MetadataBadge icon={<Zap className="w-3.5 h-3.5" />} value={`${metadata.bpm} BPM`} accent />
              )}
              {metadata.key && (
                <MetadataBadge icon={<KeyRound className="w-3.5 h-3.5" />} value={metadata.key} accent />
              )}
            </motion.div>

            {/* Seekable Progress with Real Waveform */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
              <SeekableProgress
                currentTime={currentTime}
                duration={duration}
                onSeek={handleSeek}
                isPlaying={isPlaying}
                isLoaded={isLoaded && !isAnalyzing}
                cuePoints={waveformData?.cuePoints || []}
                waveformPeaks={waveformData?.peaks}
              />
            </motion.div>

            {/* Cue Points */}
            {waveformData && waveformData.cuePoints.length > 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                <CuePointsBar cuePoints={waveformData.cuePoints} duration={duration} onSeek={handleSeek} />
              </motion.div>
            )}

            {isAnalyzing && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-theme-muted mt-2 flex items-center gap-2"
              >
                <motion.span
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  ⏳
                </motion.span>
                Analyzing audio waveform...
              </motion.p>
            )}

            {/* File Info */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="flex items-center gap-2 pt-4 border-t mt-4"
              style={{ borderColor: "var(--theme-border-light)" }}
            >
              <Badge
                variant="outline"
                className="text-xs px-3 py-1"
                style={{
                  backgroundColor: "rgba(255,255,255,0.05)",
                  color: "var(--theme-text-muted)",
                  borderColor: "var(--theme-border)",
                }}
              >
                <Volume2 className="w-3 h-3 mr-1.5" />
                {metadata.fileType}
              </Badge>
              {metadata.hasArtwork && (
                <Badge
                  variant="outline"
                  className="text-xs px-3 py-1"
                  style={{
                    backgroundColor: "rgba(var(--theme-primary-rgb), 0.1)",
                    color: "var(--theme-primary)",
                    borderColor: "rgba(var(--theme-primary-rgb), 0.3)",
                  }}
                >
                  <Image className="w-3 h-3 mr-1.5" />
                  Has Artwork
                </Badge>
              )}
            </motion.div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface MetadataBadgeProps {
  icon: React.ReactNode;
  value: string;
  accent?: boolean;
}

function MetadataBadge({ icon, value, accent = false }: MetadataBadgeProps) {
  return (
    <Badge
      variant="outline"
      className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium"
      style={{
        backgroundColor: accent ? "rgba(var(--theme-primary-rgb), 0.15)" : "rgba(255,255,255,0.05)",
        color: accent ? "var(--theme-primary)" : "var(--theme-text-muted)",
        borderColor: accent ? "rgba(var(--theme-primary-rgb), 0.3)" : "var(--theme-border)",
      }}
    >
      <span style={{ color: accent ? "var(--theme-primary)" : "var(--theme-text-muted)" }}>{icon}</span>
      {value}
    </Badge>
  );
}
