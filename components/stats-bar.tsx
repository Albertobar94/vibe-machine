"use client";

import { Heart, Trash2, SkipForward, Disc3, Flame, Trophy, Zap, Star } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface StatsBarProps {
  currentTrack: number;
  totalTracks: number;
  stats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  };
  streak?: number;
}

export function StatsBar({ currentTrack, totalTracks, stats, streak = 0 }: StatsBarProps) {
  const progress = totalTracks > 0 ? (currentTrack / totalTracks) * 100 : 0;
  const xp = stats.liked * 100 + stats.disliked * 50 + stats.skipped * 10;
  const level = Math.floor(xp / 500) + 1;
  const xpInLevel = xp % 500;
  const xpToNextLevel = 500;

  return (
    <motion.div
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="space-y-3"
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
        {/* Left: Track Counter with Vinyl */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="relative">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center"
              style={{
                background: `conic-gradient(var(--theme-primary) ${progress}%, rgba(255,255,255,0.1) ${progress}%)`,
              }}
            >
              <div
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: "var(--theme-bg)" }}
              >
                <Disc3
                  className="w-5 h-5 sm:w-6 sm:h-6"
                  style={{ color: "var(--theme-primary)" }}
                />
              </div>
            </motion.div>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span
                className="text-3xl sm:text-4xl font-black"
                style={{ color: "var(--theme-primary)" }}
              >
                {currentTrack}
              </span>
              <span className="text-base sm:text-lg text-theme-muted font-medium">
                / {totalTracks}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-theme-muted">
              {totalTracks - currentTrack} tracks remaining
            </p>
          </div>
        </div>

        {/* Center: Progress & Level */}
        <div className="hidden md:flex flex-col items-center gap-2 flex-1 max-w-sm">
          {/* XP Bar */}
          <div className="w-full">
            <div className="flex justify-between items-center mb-1">
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4" style={{ color: "var(--theme-primary)" }} />
                <span className="text-sm font-bold text-theme">Level {level}</span>
              </div>
              <span className="text-xs text-theme-muted">
                {xpInLevel} / {xpToNextLevel} XP
              </span>
            </div>
            <div
              className="h-2 rounded-full overflow-hidden"
              style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
            >
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: "var(--theme-primary)" }}
                initial={{ width: 0 }}
                animate={{ width: `${(xpInLevel / xpToNextLevel) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>

          {/* Session Progress */}
          <div className="w-full">
            <div
              className="h-1 rounded-full overflow-hidden"
              style={{ backgroundColor: "rgba(255,255,255,0.05)" }}
            >
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: "var(--theme-text-muted)" }}
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        </div>

        {/* Right: Stats & Streak */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Streak */}
          <AnimatePresence>
            {streak >= 2 && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                className="flex items-center gap-1 px-3 py-2 rounded-full"
                style={{
                  background: "linear-gradient(135deg, #f97316, #ef4444)",
                  boxShadow: "0 4px 15px rgba(249, 115, 22, 0.4)",
                }}
              >
                <Flame className="w-4 h-4 text-white" />
                <span className="text-sm font-black text-white">{streak}</span>
              </motion.div>
            )}
          </AnimatePresence>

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
      </div>

      {/* XP Points Indicator (Mobile) */}
      <div
        className="flex md:hidden items-center justify-between px-4 py-2 rounded-xl"
        style={{ backgroundColor: "rgba(var(--theme-primary-rgb), 0.1)" }}
      >
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4" style={{ color: "var(--theme-primary)" }} />
          <span className="text-sm font-bold" style={{ color: "var(--theme-primary)" }}>
            {xp} XP
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4" style={{ color: "var(--theme-primary)" }} />
          <span className="text-sm font-bold text-theme">Level {level}</span>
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
    switch (variant) {
      case "success":
        return {
          backgroundColor: "rgba(var(--theme-success-rgb), 0.15)",
          color: "var(--theme-success)",
        };
      case "danger":
        return {
          backgroundColor: "rgba(var(--theme-danger-rgb), 0.15)",
          color: "var(--theme-danger)",
        };
      case "muted":
        return {
          backgroundColor: "rgba(255,255,255,0.05)",
          color: "var(--theme-text-muted)",
        };
    }
  };

  return (
    <motion.div
      key={value}
      initial={{ scale: 1 }}
      animate={{ scale: [1, 1.1, 1] }}
      transition={{ duration: 0.2 }}
      className={`flex items-center gap-1.5 px-3 py-2 rounded-full ${
        hideOnMobile ? "hidden sm:flex" : "flex"
      }`}
      style={getStyles()}
      role="status"
      aria-label={`${label}: ${value}`}
    >
      {icon}
      <span className="text-sm font-black tabular-nums">{value}</span>
    </motion.div>
  );
}
