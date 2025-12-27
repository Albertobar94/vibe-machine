"use client";

import { motion } from "framer-motion";
import { Disc, Heart, Trash2 } from "lucide-react";

interface SessionStatsHeaderProps {
  currentTrack: number;
  totalTracks: number;
  stats: {
    liked: number;
    disliked: number;
  };
}

export function SessionStatsHeader({ currentTrack, totalTracks, stats }: SessionStatsHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between rounded-t-2xl border-b border-gray-800/50 bg-[#111] px-6 py-3 lg:px-8"
      role="region"
      aria-label="Session statistics"
    >
      <div className="flex items-center gap-3">
        <div className="relative">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-800 bg-[#1a1a1a] text-theme-primary">
            <Disc size={16} className="animate-spin-slow" />
          </div>
          <div className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-theme-primary shadow-[0_0_6px_var(--theme-primary)]" />
        </div>
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold tabular-nums text-theme-primary">
              {currentTrack}
            </span>
            <span className="text-sm font-medium text-gray-500">/ {totalTracks}</span>
          </div>
          <div className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
            {totalTracks - currentTrack} Tracks Left
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div
          className="flex items-center gap-1 rounded-lg border border-gray-800 bg-[#1a1a1a] px-3 py-1.5"
          role="status"
          aria-label={`Liked: ${stats.liked}`}
        >
          <Heart size={14} className="text-gray-400" />
          <span className="font-mono text-sm text-gray-300">{stats.liked}</span>
        </div>
        <div
          className="flex items-center gap-1 rounded-lg border border-gray-800 bg-[#1a1a1a] px-3 py-1.5"
          role="status"
          aria-label={`Deleted: ${stats.disliked}`}
        >
          <Trash2 size={14} className="text-gray-400" />
          <span className="font-mono text-sm text-gray-300">{stats.disliked}</span>
        </div>
      </div>
    </motion.div>
  );
}
