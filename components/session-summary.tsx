"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Heart,
  Trash2,
  SkipForward,
  Trophy,
  Sparkles,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";
import { motion } from "framer-motion";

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
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Card
          className="overflow-hidden backdrop-blur-2xl border"
          style={{
            backgroundColor: "var(--theme-bg-card)",
            borderColor: "var(--theme-border)",
          }}
        >
          <CardContent className="p-0">
            {/* Header */}
            <div className="relative px-8 pt-12 pb-8 text-center overflow-hidden">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
              >
                <div
                  className="w-24 h-24 mx-auto rounded-full flex items-center justify-center shadow-2xl"
                  style={{
                    backgroundColor: "var(--theme-primary)",
                    boxShadow: `0 20px 40px rgba(var(--theme-primary-rgb), 0.4)`,
                  }}
                >
                  <Trophy className="w-12 h-12 text-black" />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="mt-6"
              >
                <h1 className="text-3xl font-bold text-theme mb-2">Session Complete!</h1>
                <p className="text-theme-muted">You've processed {stats.total} tracks</p>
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
                  icon={<Heart className="w-5 h-5" />}
                  label="Liked"
                  value={stats.liked}
                  variant="success"
                />
                <StatCard
                  icon={<Trash2 className="w-5 h-5" />}
                  label="Trashed"
                  value={stats.disliked}
                  variant="danger"
                />
                <StatCard
                  icon={<SkipForward className="w-5 h-5" />}
                  label="Skipped"
                  value={stats.skipped}
                  variant="muted"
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
              <div
                className="relative p-6 rounded-2xl border overflow-hidden"
                style={{
                  borderColor: "var(--theme-border)",
                  backgroundColor: "rgba(255,255,255,0.03)",
                }}
              >
                <motion.div
                  className="absolute inset-0 opacity-10"
                  style={{ backgroundColor: "var(--theme-primary)" }}
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                />

                <div className="relative text-center">
                  <p className="text-sm text-theme-muted mb-2">Like Rate</p>
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-5xl font-bold" style={{ color: "var(--theme-primary)" }}>
                      {likePercentage}%
                    </span>
                    {likePercentage >= 50 && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", delay: 0.8 }}
                      >
                        <Sparkles className="w-6 h-6" style={{ color: "var(--theme-primary)" }} />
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
                <CheckCircle2 className="w-4 h-4" style={{ color: "var(--theme-success)" }} />
                <span>Cleaned {cleanedCount} tracks from your library</span>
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
                className="w-full h-14 text-base font-bold shadow-xl transition-all"
                style={{
                  backgroundColor: "var(--theme-primary)",
                  color: "#000",
                  boxShadow: `0 15px 40px rgba(var(--theme-primary-rgb), 0.4)`,
                }}
              >
                <RotateCcw className="w-5 h-5 mr-2" />
                Start New Session
              </Button>
            </motion.div>
          </CardContent>
        </Card>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-center text-sm mt-6 text-theme-muted"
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
}

function StatCard({ icon, label, value, variant }: StatCardProps) {
  const getStyles = () => {
    switch (variant) {
      case "success":
        return {
          bg: "rgba(var(--theme-success-rgb), 0.1)",
          border: "rgba(var(--theme-success-rgb), 0.2)",
          color: "var(--theme-success)",
        };
      case "danger":
        return {
          bg: "rgba(var(--theme-danger-rgb), 0.1)",
          border: "rgba(var(--theme-danger-rgb), 0.2)",
          color: "var(--theme-danger)",
        };
      case "muted":
        return {
          bg: "rgba(255,255,255,0.05)",
          border: "rgba(255,255,255,0.1)",
          color: "var(--theme-text-muted)",
        };
    }
  };

  const styles = getStyles();

  return (
    <div
      className="p-4 rounded-xl border text-center"
      style={{
        backgroundColor: styles.bg,
        borderColor: styles.border,
      }}
    >
      <div className="flex justify-center mb-2" style={{ color: styles.color }}>
        {icon}
      </div>
      <p className="text-xs text-theme-muted mb-1">{label}</p>
      <p className="text-2xl font-bold" style={{ color: styles.color }}>
        {value}
      </p>
    </div>
  );
}
