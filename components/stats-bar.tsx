"use client";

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

export function StatsBar({ currentTrack, totalTracks, stats }: StatsBarProps) {
  const progress = totalTracks > 0 ? (currentTrack / totalTracks) * 100 : 0;

  return (
    <motion.div
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
    >
      {/* Main Stats Bar */}
      <div
        className="flex items-center justify-between gap-3 sm:gap-6 p-4 sm:p-5 rounded-2xl backdrop-blur-xl border"
        style={{
          backgroundColor: "var(--theme-bg-card)",
          borderColor: "var(--theme-border)",
        }}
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
              <div
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center"
                style={{ backgroundColor: "var(--theme-bg)" }}
              >
                <Disc3
                  className="w-4 h-4 sm:w-5 sm:h-5"
                  style={{ color: "var(--theme-primary)", opacity: 0.9 }}
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span
                className="text-3xl sm:text-4xl font-bold tabular-nums"
                style={{ color: "var(--theme-primary)" }}
              >
                {currentTrack}
              </span>
              <span className="text-base sm:text-lg font-medium" style={{ color: "rgba(255,255,255,0.4)" }}>
                / {totalTracks}
              </span>
            </div>
            <p className="text-xs sm:text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
              {totalTracks - currentTrack} left
            </p>
          </div>
        </div>

        {/* Center: Session Progress - Subtle */}
        <div className="hidden md:flex flex-col items-center gap-2 flex-1 max-w-sm">
          <div className="w-full">
            <div
              className="h-1 rounded-full overflow-hidden"
              style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
            >
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: "var(--theme-primary)", opacity: 0.7 }}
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
              variant="success"
              label="Liked"
            />
            <StatPill
              icon={<Trash2 className="w-4 h-4" />}
              value={stats.disliked}
              variant="danger"
              label="Trashed"
            />
            <StatPill
              icon={<SkipForward className="w-4 h-4" />}
              value={stats.skipped}
              variant="muted"
              label="Skipped"
              hideOnMobile
            />
        </div>
      </div>
    </motion.div>
  );
}

interface StatPillProps {
  icon: React.ReactNode;
  value: number;
  variant: "success" | "danger" | "muted";
  label: string;
  hideOnMobile?: boolean;
}

function StatPill({ icon, value, variant, label, hideOnMobile }: StatPillProps) {
  const getStyles = () => {
    // Unified subtle styling - less visual noise
    return {
      backgroundColor: "rgba(255,255,255,0.04)",
      color: "rgba(255,255,255,0.6)",
    };
  };

  return (
    <motion.div
      key={value}
      initial={{ scale: 1 }}
      animate={{ scale: [1, 1.05, 1] }}
      transition={{ duration: 0.15 }}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${
        hideOnMobile ? "hidden sm:flex" : "flex"
      }`}
      style={getStyles()}
      role="status"
      aria-label={`${label}: ${value}`}
    >
      <span style={{ opacity: 0.5 }}>{icon}</span>
      <span className="text-sm font-bold tabular-nums">{value}</span>
    </motion.div>
  );
}
