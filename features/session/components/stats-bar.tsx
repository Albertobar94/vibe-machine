"use client";

import { memo, useMemo } from "react";
import { Heart, Trash2, SkipForward, Disc3 } from "lucide-react";
import { motion } from "framer-motion";

interface StatsBarProps {
  currentTrack: number;
  totalTracks: number;
  stats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  };
}

export const StatsBar = memo(function StatsBar({ currentTrack, totalTracks, stats }: StatsBarProps) {
  const progress = useMemo(
    () => (totalTracks > 0 ? (currentTrack / totalTracks) * 100 : 0),
    [currentTrack, totalTracks]
  );

  return (
    <motion.div
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
    >
      {/* Main Stats Bar */}
      <div
        className="flex items-center justify-between gap-3 sm:gap-6 p-4 sm:p-5 rounded-2xl backdrop-blur-xl border bg-theme-card border-theme"
        role="region"
        aria-label="Session statistics"
      >
        {/* Left: Track Counter - Simplified */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="relative">
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center"
              style={{
                background: `conic-gradient(var(--theme-primary) ${progress}%, rgba(255,255,255,0.06) ${progress}%)`,
              }}
            >
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center bg-theme">
                <Disc3 className="w-4 h-4 sm:w-5 sm:h-5 text-theme-primary opacity-90" />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-bold tabular-nums text-theme-primary">
                {currentTrack}
              </span>
              <span className="text-base sm:text-lg font-medium text-white/40">
                / {totalTracks}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-white/40">
              {totalTracks - currentTrack} left
            </p>
          </div>
        </div>

        {/* Center: Session Progress - Subtle */}
        <div className="hidden md:flex flex-col items-center gap-2 flex-1 max-w-sm">
          <div className="w-full">
            <div className="h-1 rounded-full overflow-hidden bg-white/5">
              <motion.div
                className="h-full rounded-full bg-theme-primary-solid opacity-70"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        </div>

        {/* Right: Stats */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <StatPill
            icon={<Heart className="w-4 h-4" />}
            value={stats.liked}
            label="Liked"
          />
          <StatPill
            icon={<Trash2 className="w-4 h-4" />}
            value={stats.disliked}
            label="Trashed"
          />
          <StatPill
            icon={<SkipForward className="w-4 h-4" />}
            value={stats.skipped}
            label="Skipped"
            hideOnMobile
          />
        </div>
      </div>
    </motion.div>
  );
});

interface StatPillProps {
  icon: React.ReactNode;
  value: number;
  label: string;
  hideOnMobile?: boolean;
}

const StatPill = memo(function StatPill({ icon, value, label, hideOnMobile }: StatPillProps) {
  return (
    <motion.div
      key={value}
      initial={{ scale: 1 }}
      animate={{ scale: [1, 1.05, 1] }}
      transition={{ duration: 0.15 }}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 text-white/60 ${
        hideOnMobile ? "hidden sm:flex" : "flex"
      }`}
      role="status"
      aria-label={`${label}: ${value}`}
    >
      <span className="opacity-50">{icon}</span>
      <span className="text-sm font-bold tabular-nums">{value}</span>
    </motion.div>
  );
});
