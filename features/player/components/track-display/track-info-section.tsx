"use client";

import { motion } from "framer-motion";
import { Clock, Edit2, HardDrive, Pause, Play, Tag, Zap } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { TrackMetadata } from "@/lib/types";
import { cn, formatFileSize, formatTime } from "@/lib/utils";

import { GenreEditor } from "../genre-editor";
import type { Decision } from "../player-interface";
import { SeekableProgress } from "../seekable-progress";

interface TrackInfoSectionProps {
  metadata: TrackMetadata;
  duration: number;
  currentTime: number;
  isPlaying: boolean;
  isLoaded: boolean;
  onSeek: (time: number) => void;
  onDecision: (decision: Decision) => void;
  onTogglePlayPause: () => void;
  hasDestination: boolean;
  pendingGenre: string | null;
  onGenreChange: (genre: string) => void;
  genreEditorOpen: boolean;
  onOpenGenreEditor: () => void;
  onCloseGenreEditor: () => void;
}

export function TrackInfoSection({
  metadata,
  duration,
  currentTime,
  isPlaying,
  isLoaded,
  onSeek,
  onDecision,
  onTogglePlayPause,
  hasDestination,
  pendingGenre,
  onGenreChange,
  genreEditorOpen,
  onOpenGenreEditor,
  onCloseGenreEditor,
}: TrackInfoSectionProps) {
  const bitrateKbps = metadata.bitrate ? Math.round(metadata.bitrate / 1000) : null;
  const displayGenre = pendingGenre || metadata.genre;
  const hasNoGenre = !displayGenre;

  return (
    <div className="flex flex-1 flex-col justify-center space-y-3 p-5 lg:p-6">
      {/* Title Section */}
      <div className="space-y-1">
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="line-clamp-2 text-2xl font-bold leading-tight tracking-tight text-theme md:text-3xl"
          data-testid="track-title"
        >
          {metadata.title || "Unknown Title"}
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col gap-1"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="cursor-pointer text-base font-semibold text-theme-secondary hover:underline md:text-lg"
              data-testid="track-artist"
            >
              {metadata.artist || "Unknown Artist"}
            </span>
            {metadata.album && (
              <>
                <span className="text-gray-600">•</span>
                <span className="cursor-pointer text-sm font-medium text-gray-400 transition-colors hover:text-white md:text-base">
                  {metadata.album}
                </span>
              </>
            )}
          </div>
        </motion.div>
      </div>

      {/* Genre Pills - Always show, editable */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="relative flex flex-wrap items-center gap-1.5"
      >
        <Badge
          variant="outline"
          className={cn(
            "inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
            hasNoGenre
              ? "border-red-500/30 bg-red-500/10 text-red-400"
              : "border-theme-primary/30 bg-theme-primary/10 text-theme-primary"
          )}
        >
          <Zap size={10} />
          <span>{displayGenre || "No Genre"}</span>
          {pendingGenre && <span className="ml-1 text-green-400">*</span>}
        </Badge>

        {/* Edit Button */}
        <button
          onClick={onOpenGenreEditor}
          className="rounded-sm p-1 text-gray-500 transition-colors hover:bg-white/5 hover:text-white"
          title="Edit genre (G)"
        >
          <Edit2 size={12} />
        </button>

        {/* Genre Editor Popover */}
        <GenreEditor
          currentGenre={displayGenre}
          onGenreChange={onGenreChange}
          isOpen={genreEditorOpen}
          onClose={onCloseGenreEditor}
        />
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="grid min-h-20 w-full grid-cols-4 gap-px overflow-hidden rounded-lg border border-white/10 bg-white/5"
      >
        {/* BPM */}
        <div className="group flex flex-col items-center justify-center bg-[#0a0a0a] px-3 py-3 transition-colors hover:bg-[#111]">
          <span className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-500 transition-colors group-hover:text-theme-primary">
            BPM
          </span>
          <span className="text-xl font-bold tabular-nums text-white">{metadata.bpm || "—"}</span>
        </div>

        {/* KEY */}
        <div className="group flex flex-col items-center justify-center bg-[#0a0a0a] px-3 py-3 transition-colors hover:bg-[#111]">
          <span className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-500 transition-colors group-hover:text-theme-primary">
            Key
          </span>
          <span className="text-xl font-bold text-white">{metadata.key || "—"}</span>
        </div>

        {/* KBPS */}
        <div className="group flex flex-col items-center justify-center bg-[#0a0a0a] px-3 py-3 transition-colors hover:bg-[#111]">
          <span className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-500 transition-colors group-hover:text-theme-primary">
            Kbps
          </span>
          <span className="text-xl font-bold tabular-nums text-white">{bitrateKbps || "—"}</span>
        </div>

        {/* TYPE */}
        <div className="group flex flex-col items-center justify-center bg-[#0a0a0a] px-3 py-3 transition-colors hover:bg-[#111]">
          <span className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-gray-500 transition-colors group-hover:text-theme-primary">
            Type
          </span>
          <span className="text-lg font-bold text-theme-primary">
            {metadata.fileType?.toUpperCase() || "—"}
          </span>
        </div>
      </motion.div>

      {/* Additional Info */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25 }}
        className="flex items-center gap-4 border-t border-white/5 pt-2 text-xs text-gray-500"
      >
        <div className="flex items-center gap-1.5">
          <Clock size={12} />
          <span>{formatTime(duration)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <HardDrive size={12} />
          <span>{formatFileSize(metadata.fileSize)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Tag size={12} />
          <span>{metadata.year || "Unknown Year"}</span>
        </div>
      </motion.div>

      {/* Waveform */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        <SeekableProgress
          currentTime={currentTime}
          duration={duration}
          onSeek={onSeek}
          isPlaying={isPlaying}
          isLoaded={isLoaded}
        />
      </motion.div>

      {/* Track Controls - Minimal elegant style */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35 }}
        className="flex items-center justify-center gap-8 pt-2"
      >
        {/* Like/Move */}
        <button
          onClick={() => onDecision("like")}
          className="text-sm font-medium tracking-wide text-gray-400 transition-colors hover:text-white"
        >
          {hasDestination ? "Move" : "Like"}
        </button>

        {/* Play/Pause - Primary action */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onTogglePlayPause}
          className="flex h-12 min-w-[120px] items-center justify-center gap-2 rounded-full bg-white font-bold text-black shadow-[0_0_20px_rgba(255,255,255,0.15)] transition-all hover:bg-gray-100"
        >
          {isPlaying ? (
            <>
              <Pause className="h-4 w-4" />
              <span className="text-sm uppercase tracking-wider">Pause</span>
            </>
          ) : (
            <>
              <Play className="ml-0.5 h-4 w-4" />
              <span className="text-sm uppercase tracking-wider">Play</span>
            </>
          )}
        </motion.button>

        {/* Delete */}
        <button
          onClick={() => onDecision("dislike")}
          className="text-sm font-medium tracking-wide text-gray-400 transition-colors hover:text-red-400"
        >
          Delete
        </button>

        {/* Skip */}
        <button
          onClick={() => onDecision("skip")}
          className="text-sm font-medium tracking-wide text-gray-400 transition-colors hover:text-white"
        >
          Skip
        </button>
      </motion.div>
    </div>
  );
}
