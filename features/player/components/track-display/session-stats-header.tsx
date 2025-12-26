"use client";

import { motion } from "framer-motion";
import { Disc3, Heart, Trash2 } from "lucide-react";

interface SessionStatsHeaderProps {
  currentTrack: number;
  totalTracks: number;
  stats: {
    liked: number;
    disliked: number;
  };
}

export function SessionStatsHeader({ currentTrack, totalTracks, stats }: SessionStatsHeaderProps) {
  const progress = totalTracks > 0 ? (currentTrack / totalTracks) * 100 : 0;

  return (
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
          <span className="text-xs font-semibold tabular-nums text-white/60">{stats.liked}</span>
        </div>
        <div
          className="flex items-center gap-1 rounded-full bg-white/5 px-2 py-1"
          role="status"
          aria-label={`Deleted: ${stats.disliked}`}
        >
          <span className="opacity-50">
            <Trash2 className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-semibold tabular-nums text-white/60">{stats.disliked}</span>
        </div>
      </div>
    </motion.div>
  );
}
