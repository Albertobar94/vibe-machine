"use client";

import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  Disc3,
  FolderInput,
  HardDrive,
  Heart,
  KeyRound,
  Music2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Tag,
  Trash2,
  Volume2,
  Zap,
} from "lucide-react";
import React from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { TrackMetadata } from "@/lib/types";
import { formatFileSize, formatTime } from "@/lib/utils";

import { useAudio, useSmartPlay } from "../controllers";
import type { Decision } from "./player-interface";
import { SeekableProgress } from "./seekable-progress";

interface TrackDisplayProps {
  metadata: TrackMetadata;
  audioRef: React.RefObject<HTMLAudioElement>;
  onDecision: (decision: Decision) => void;
  hasDestination: boolean;
  hasEditFolder?: boolean;
  currentTrack?: number;
  totalTracks?: number;
  stats?: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  };
}

export function TrackDisplay({
  metadata,
  onDecision,
  hasDestination,
  hasEditFolder = false,
  currentTrack = 1,
  totalTracks = 1,
  stats = { total: 0, liked: 0, disliked: 0, skipped: 0 },
}: TrackDisplayProps) {
  // Use controller hooks
  const {
    isPlaying,
    isLoaded,
    currentTime,
    duration,
    artworkUrl,
    artworkLoading,
    togglePlayPause,
    seek,
  } = useAudio();

  const {
    active: smartPlayActive,
    currentSectionIndex,
    settings: smartPlaySettings,
    toggle: toggleSmartPlay,
    replay: replaySmartPlay,
  } = useSmartPlay();

  const progress = totalTracks > 0 ? (currentTrack / totalTracks) * 100 : 0;

  return (
    <Card className="overflow-hidden border bg-theme-card backdrop-blur-2xl border-theme">
      <CardContent className="p-0">
        {/* Session Stats Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between gap-4 border-b bg-white/5 px-4 py-3 border-theme"
          role="region"
          aria-label="Session statistics"
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(var(--theme-primary) ${progress}%, rgba(255,255,255,0.06) ${progress}%)`,
              }}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-theme-card">
                <Disc3 className="h-4 w-4 text-theme-primary opacity-90" />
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
              className="flex items-center gap-1 rounded-full bg-white/5 px-2 py-1"
              role="status"
              aria-label={`Liked: ${stats.liked}`}
            >
              <span className="opacity-50">
                <Heart className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-semibold tabular-nums text-white/60">
                {stats.liked}
              </span>
            </div>
            <div
              className="flex items-center gap-1 rounded-full bg-white/5 px-2 py-1"
              role="status"
              aria-label={`Deleted: ${stats.disliked}`}
            >
              <span className="opacity-50">
                <Trash2 className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-semibold tabular-nums text-white/60">
                {stats.disliked}
              </span>
            </div>
          </div>
        </motion.div>

        {/* Smart Play Status Bar */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`border-b px-4 py-3 ${
            smartPlayActive
              ? "bg-theme-primary-8 border-theme-primary-20"
              : "bg-white/5 border-theme"
          }`}
          role="status"
          aria-live="polite"
          aria-label={
            smartPlayActive
              ? `Smart Play active, clip ${currentSectionIndex + 1} of ${smartPlaySettings.timestamps.length}`
              : "Smart Play ready"
          }
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`h-2 w-2 rounded-full ${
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
                <span className="ml-2 text-xs text-theme-muted">
                  {smartPlaySettings.duration}s × {smartPlaySettings.timestamps.length} sections
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {smartPlayActive && (
                <>
                  <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
                    {smartPlaySettings.timestamps.map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 w-1.5 rounded-full transition-colors ${
                          idx <= currentSectionIndex
                            ? "opacity-90 bg-theme-primary-solid"
                            : "bg-white/15 opacity-30"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="rounded bg-white/10 px-2.5 py-0.5 text-xs font-medium tabular-nums text-white/70">
                    {currentSectionIndex + 1}/{smartPlaySettings.timestamps.length}
                  </div>
                </>
              )}
            </div>
          </div>
          {smartPlayActive && (
            <div className="mt-2">
              <div className="h-0.5 overflow-hidden rounded-full bg-white/5">
                <motion.div
                  className="h-full rounded-full opacity-60 bg-theme-primary-solid"
                  initial={{ width: "0%" }}
                  animate={{
                    width: `${((currentSectionIndex + 1) / smartPlaySettings.timestamps.length) * 100}%`,
                  }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            </div>
          )}
        </motion.div>

        <div className="flex h-full flex-col lg:flex-row">
          {/* Artwork Section */}
          <div className="relative flex-shrink-0 lg:w-[320px] xl:w-[400px]">
            <div
              className="group relative aspect-square cursor-pointer overflow-hidden bg-black/50"
              onClick={togglePlayPause}
              role="button"
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {artworkLoading ? (
                <Skeleton className="h-full w-full" />
              ) : artworkUrl ? (
                <motion.img
                  initial={{ scale: 1.1, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  src={artworkUrl}
                  alt={`Album artwork for ${metadata.title}`}
                  className="h-full w-full object-cover"
                  data-testid="album-artwork"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3">
                  <motion.div
                    style={{ willChange: isPlaying ? "transform" : "auto" }}
                    animate={isPlaying ? { rotate: 360 } : {}}
                    transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                  >
                    <Disc3 className="h-32 w-32 text-theme-muted opacity-20" />
                  </motion.div>
                  <p className="text-sm text-theme-muted opacity-50">No Artwork</p>
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex h-24 w-24 items-center justify-center rounded-full bg-theme-primary-solid"
                >
                  {isPlaying ? (
                    <Pause className="h-10 w-10 text-black" data-testid="pause-button" />
                  ) : (
                    <Play className="ml-1 h-10 w-10 text-black" data-testid="play-button" />
                  )}
                </motion.div>
              </div>
              {isPlaying && (
                <motion.div
                  className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-black/85 px-4 py-2 backdrop-blur-md"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <motion.div className="flex h-5 items-end gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <motion.div
                        key={i}
                        className="h-5 w-1 origin-bottom rounded-full bg-theme-primary-solid"
                        style={{ willChange: "transform" }}
                        animate={{ scaleY: [0.3, 1, 0.3] }}
                        transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                      />
                    ))}
                  </motion.div>
                  <span className="text-sm font-bold text-theme">NOW PLAYING</span>
                </motion.div>
              )}
            </div>
          </div>

          {/* Info Section */}
          <div className="flex flex-1 flex-col justify-between p-4 lg:p-6">
            <div className="space-y-2">
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="line-clamp-2 text-2xl font-black leading-tight text-theme lg:text-3xl"
                data-testid="track-title"
              >
                {metadata.title || "Unknown Title"}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="line-clamp-1 text-lg font-semibold text-theme-secondary lg:text-xl"
                data-testid="track-artist"
              >
                {metadata.artist || "Unknown Artist"}
              </motion.p>
              {metadata.album && (
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="line-clamp-1 text-base text-theme-muted"
                  data-testid="track-album"
                >
                  {metadata.album}
                </motion.p>
              )}
            </div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.15 }}
              className="my-2 flex flex-wrap gap-2"
            >
              <MetadataBadge
                icon={<Clock className="h-3.5 w-3.5" />}
                value={formatTime(duration)}
                large
              />
              {metadata.bpm && (
                <MetadataBadge
                  icon={<Zap className="h-3.5 w-3.5" />}
                  value={`${metadata.bpm} BPM`}
                  accent
                  large
                />
              )}
              {metadata.key && (
                <MetadataBadge
                  icon={<KeyRound className="h-3.5 w-3.5" />}
                  value={metadata.key}
                  accent
                  large
                />
              )}
              <MetadataBadge
                icon={<HardDrive className="h-3.5 w-3.5" />}
                value={formatFileSize(metadata.fileSize)}
              />
              <MetadataBadge icon={<Volume2 className="h-3.5 w-3.5" />} value={metadata.fileType} />
              {metadata.bitrate && metadata.bitrate > 0 && (
                <BitrateQualityBadge bitrate={Math.round(metadata.bitrate / 1000)} />
              )}
              {metadata.year && (
                <MetadataBadge
                  icon={<Calendar className="h-3.5 w-3.5" />}
                  value={metadata.year.toString()}
                />
              )}
              {metadata.genre && (
                <MetadataBadge
                  icon={<Tag className="h-3.5 w-3.5" />}
                  value={metadata.genre}
                  accent
                />
              )}
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <SeekableProgress
                currentTime={currentTime}
                duration={duration}
                onSeek={seek}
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
          className="border-t border-theme-light px-4 pb-3 lg:px-6 lg:pb-4"
        >
          <TrackControls
            onDecision={onDecision}
            onReplay={replaySmartPlay}
            onSmartPlayToggle={toggleSmartPlay}
            hasDestination={hasDestination}
            hasEditFolder={hasEditFolder}
            smartPlayActive={smartPlayActive}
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
          ? "text-theme-primary bg-theme-primary-10 border-theme-primary-20"
          : "border-white/10 bg-white/5 text-white/50"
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
      className="flex items-center gap-2 border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-white/50"
      title={`${quality.description} - ${bitrate} kbps`}
    >
      <Music2 className="h-3.5 w-3.5" />
      <span className="font-bold">{bitrate}</span>
      <span className="text-xs opacity-70">kbps</span>
      <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/60">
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
    <div className="space-y-3 pt-3">
      {/* Smart Play Control */}
      <div className="space-y-3 border-b border-theme-light pb-3">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-theme-primary opacity-80" />
          <span className="text-xs font-semibold uppercase tracking-wider text-theme-primary opacity-80">
            Smart Play Controls
          </span>
        </div>
        <div className="flex items-center justify-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onSmartPlayToggle}
            className={`relative flex items-center gap-3 rounded-xl px-6 py-3 text-base font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-opacity-50 ${
              smartPlayActive
                ? "border border-white/10 bg-white/10 text-white/90"
                : "text-black bg-theme-primary-solid"
            }`}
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
                <Square className="h-4 w-4" />
                <span>Stop Smart Play</span>
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                <span>Start Smart Play</span>
              </>
            )}
          </motion.button>
          <button
            onClick={onReplay}
            disabled={!smartPlayActive}
            className="rounded-lg bg-transparent px-4 py-2 text-sm font-medium text-white/50 transition-all hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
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
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
        {smartPlayActive && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center justify-center gap-2 pt-1"
          >
            <div className="flex items-center gap-2 rounded-lg px-3 py-1.5 bg-theme-primary-8">
              <kbd className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold">
                SPACE
              </kbd>
              <span className="text-xs text-white/60">to pause/resume</span>
              <span className="text-xs opacity-50">•</span>
              <kbd className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold">
                ←
              </kbd>
              <kbd className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold">
                →
              </kbd>
              <span className="text-xs text-white/60">to navigate sections</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Track Decision Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="mb-2 w-full text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-white/40">
            Track Actions
          </span>
        </div>
        <CompactButton
          icon={
            hasDestination ? <FolderInput className="h-5 w-5" /> : <Heart className="h-5 w-5" />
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
        {hasEditFolder && (
          <CompactButton
            icon={<FolderInput className="h-4 w-4" />}
            label="Edit"
            onClick={() => onDecision("edit")}
            variant="muted"
            shortcut="E"
            title="Move track to edit folder for improvements (E)"
            data-testid="edit-button"
          />
        )}
        <CompactButton
          icon={<Trash2 className="h-4 w-4" />}
          label="Delete"
          onClick={() => onDecision("dislike")}
          variant="muted"
          shortcut="D"
          title="Move track to trash (D)"
        />
        <CompactButton
          icon={<SkipForward className="h-4 w-4" />}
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
  "data-testid"?: string;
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
  "data-testid": dataTestId,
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
      } ${disabled ? "cursor-not-allowed opacity-50" : ""} ${variantClasses[variant]}`}
      title={title}
      aria-label={ariaLabel || (shortcut ? `${label} (${shortcut})` : label)}
      aria-disabled={disabled}
      data-testid={dataTestId}
    >
      {icon}
      <span>{label}</span>
      {shortcut && (
        <kbd
          className={`ml-1 rounded px-1.5 py-0.5 font-mono text-[10px] ${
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
