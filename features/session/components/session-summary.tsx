"use client";

import { motion } from "framer-motion";
import {
  CheckCircle2,
  Heart,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface SessionSummaryProps {
  stats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  };
  onRestart: () => void;
}

export function SessionSummary({ stats, onRestart }: SessionSummaryProps) {
  const likePercentage = stats.total > 0 ? Math.round((stats.liked / stats.total) * 100) : 0;
  const cleanedCount = stats.liked + stats.disliked;

  return (
    <div className="flex min-h-screen items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Card className="overflow-hidden border bg-theme-card backdrop-blur-2xl border-theme">
          <CardContent className="p-0">
            {/* Header */}
            <div className="relative overflow-hidden px-8 pb-8 pt-12 text-center">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
              >
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-theme-primary-solid">
                  <Trophy className="h-12 w-12 text-black" data-testid="trophy-icon" />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="mt-6"
              >
                <h1
                  className="mb-2 text-3xl font-bold text-theme"
                  data-testid="session-complete-heading"
                >
                  Session Complete!
                </h1>
                <p className="text-theme-muted" data-testid="total-tracks">
                  You've processed {stats.total} tracks
                </p>
              </motion.div>
            </div>

            {/* Stats */}
            <div className="px-8 pb-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="grid grid-cols-3 gap-3"
              >
                <StatCard
                  icon={<Heart className="h-5 w-5" />}
                  label="Liked"
                  value={stats.liked}
                  variant="success"
                  testId="stat-liked"
                />
                <StatCard
                  icon={<Trash2 className="h-5 w-5" />}
                  label="Trashed"
                  value={stats.disliked}
                  variant="danger"
                  testId="stat-trashed"
                />
                <StatCard
                  icon={<SkipForward className="h-5 w-5" />}
                  label="Skipped"
                  value={stats.skipped}
                  variant="muted"
                  testId="stat-skipped"
                />
              </motion.div>
            </div>

            {/* Like Rate */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="px-8 pb-6"
            >
              <div className="relative overflow-hidden rounded-2xl border bg-white/[0.03] p-6 border-theme">
                <motion.div
                  className="absolute inset-0 opacity-10 bg-theme-primary-solid"
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                />

                <div className="relative text-center">
                  <p className="mb-2 text-sm text-theme-muted">Like Rate</p>
                  <div className="flex items-center justify-center gap-2">
                    <span
                      className="text-5xl font-bold text-theme-primary"
                      data-testid="like-percentage"
                    >
                      {likePercentage}%
                    </span>
                    {likePercentage >= 50 && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", delay: 0.8 }}
                      >
                        <Sparkles
                          className="h-6 w-6 text-theme-primary"
                          data-testid="sparkle-icon"
                        />
                      </motion.div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Summary */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="px-8 pb-6"
            >
              <div className="flex items-center justify-center gap-2 text-sm text-theme-muted">
                <CheckCircle2 className="h-4 w-4 text-theme-success" />
                <span data-testid="cleaned-count">
                  Cleaned {cleanedCount} tracks from your library
                </span>
              </div>
            </motion.div>

            {/* Action */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="p-8 pt-0"
            >
              <Button
                onClick={onRestart}
                className="h-14 w-full text-base font-bold text-black transition-all bg-theme-primary-solid"
                data-testid="restart-button"
              >
                <RotateCcw className="mr-2 h-5 w-5" />
                Start New Session
              </Button>
            </motion.div>
          </CardContent>
        </Card>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-6 text-center text-sm text-theme-muted"
        >
          Your library is looking cleaner! ✨
        </motion.p>
      </motion.div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  variant: "success" | "danger" | "muted";
  testId?: string;
}

function StatCard({ icon, label, value, variant: _variant, testId }: StatCardProps) {
  return (
    <div
      className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 text-center"
      role="status"
      aria-label={`${label}: ${value}`}
      data-testid={testId}
    >
      <div className="mb-2 flex justify-center text-white/50">{icon}</div>
      <p className="mb-1 text-xs text-white/50">{label}</p>
      <p className="text-2xl font-bold tabular-nums text-white/90">{value}</p>
    </div>
  );
}
