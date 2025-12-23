"use client";

import { motion } from "framer-motion";
import { Disc3, Heart, SkipForward, Trash2 } from "lucide-react";
import { memo, useMemo } from "react";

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

export const StatsBar = memo(function StatsBar({
  currentTrack,
  totalTracks,
  stats,
}: StatsBarProps) {
  const progress = useMemo(
    () => (totalTracks > 0 ? (currentTrack / totalTracks) * 100 : 0),
    [currentTrack, totalTracks]
  );

  return (
    <motion.div initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
      {/* Main Stats Bar */}
      <div
        className="flex items-center justify-between gap-3 rounded-2xl border bg-theme-card p-4 backdrop-blur-xl border-theme sm:gap-6 sm:p-5"
        role="region"
        aria-label="Session statistics"
        data-testid="stats-bar-container"
      >
        {/* Left: Track Counter - Simplified */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="relative">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-full sm:h-14 sm:w-14"
              style={{
                background: `conic-gradient(var(--theme-primary) ${progress}%, rgba(255,255,255,0.06) ${progress}%)`,
              }}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-theme sm:h-11 sm:w-11">
                <Disc3 className="h-4 w-4 text-theme-primary opacity-90 sm:h-5 sm:w-5" />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span
                className="text-3xl font-bold tabular-nums text-theme-primary sm:text-4xl"
                data-testid="tracks-processed-count"
              >
                {currentTrack}
              </span>
              <span className="text-base font-medium text-white/40 sm:text-lg">
                / {totalTracks}
              </span>
            </div>
            <p className="text-xs text-white/40 sm:text-sm">{totalTracks - currentTrack} left</p>
          </div>
        </div>

        {/* Center: Session Progress - Subtle */}
        <div className="hidden max-w-sm flex-1 flex-col items-center gap-2 md:flex">
          <div className="w-full">
            <div
              className="h-1 overflow-hidden rounded-full bg-white/5"
              data-testid="session-progress-bar"
            >
              <motion.div
                className="h-full rounded-full opacity-70 bg-theme-primary-solid"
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
            icon={<Heart className="h-4 w-4" />}
            value={stats.liked}
            label="Liked"
            testId="liked-count"
          />
          <StatPill
            icon={<Trash2 className="h-4 w-4" />}
            value={stats.disliked}
            label="Trashed"
            testId="disliked-count"
          />
          <StatPill
            icon={<SkipForward className="h-4 w-4" />}
            value={stats.skipped}
            label="Skipped"
            hideOnMobile
            testId="skipped-count"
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
  testId?: string;
}

const StatPill = memo(function StatPill({
  icon,
  value,
  label,
  hideOnMobile,
  testId,
}: StatPillProps) {
  return (
    <motion.div
      key={value}
      initial={{ scale: 1 }}
      animate={{ scale: [1, 1.05, 1] }}
      transition={{ duration: 0.15 }}
      className={`flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5 text-white/60 ${
        hideOnMobile ? "hidden sm:flex" : "flex"
      }`}
      role="status"
      aria-label={`${label}: ${value}`}
      data-testid={testId}
    >
      <span className="opacity-50">{icon}</span>
      <span className="text-sm font-bold tabular-nums">{value}</span>
    </motion.div>
  );
});
