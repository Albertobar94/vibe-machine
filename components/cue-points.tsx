"use client";

import { motion } from "framer-motion";
import { Zap, Volume2, VolumeX, TrendingUp, TrendingDown } from "lucide-react";
import type { CuePoint } from "@/lib/audio-analyzer";

interface CuePointsProps {
  cuePoints: CuePoint[];
  duration: number;
  onSeek: (time: number) => void;
}

export function CuePointsBar({ cuePoints, duration, onSeek }: CuePointsProps) {
  if (cuePoints.length === 0 || duration <= 0) return null;

  const getCueIcon = (type: CuePoint["type"]) => {
    switch (type) {
      case "drop":
        return <TrendingUp className="w-3 h-3" />;
      case "break":
        return <TrendingDown className="w-3 h-3" />;
      case "loud":
        return <Volume2 className="w-3 h-3" />;
      case "quiet":
        return <VolumeX className="w-3 h-3" />;
      default:
        return <Zap className="w-3 h-3" />;
    }
  };

  const getCueColor = (type: CuePoint["type"]) => {
    switch (type) {
      case "drop":
        return { bg: "#ef4444", text: "#fff" }; // red
      case "break":
        return { bg: "#3b82f6", text: "#fff" }; // blue
      case "loud":
        return { bg: "#f97316", text: "#fff" }; // orange
      case "quiet":
        return { bg: "#8b5cf6", text: "#fff" }; // purple
      default:
        return { bg: "var(--theme-primary)", text: "#000" };
    }
  };

  return (
    <div className="mt-3">
      <p className="text-xs text-theme-muted mb-2 flex items-center gap-1">
        <Zap className="w-3 h-3" style={{ color: "var(--theme-primary)" }} />
        Cue Points (click to jump)
      </p>
      <div className="flex flex-wrap gap-1.5">
        {cuePoints.map((cue, index) => {
          const color = getCueColor(cue.type);
          const position = (cue.time / duration) * 100;

          return (
            <motion.button
              key={`${cue.type}-${cue.time}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => onSeek(cue.time)}
              className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold transition-all hover:scale-105 hover:brightness-110"
              style={{
                backgroundColor: color.bg,
                color: color.text,
              }}
              title={`Jump to ${formatTime(cue.time)}`}
            >
              {getCueIcon(cue.type)}
              <span>{formatTime(cue.time)}</span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

export function CuePointsTimeline({
  cuePoints,
  duration,
  onSeek,
}: CuePointsProps) {
  if (cuePoints.length === 0 || duration <= 0) return null;

  const getCueColor = (type: CuePoint["type"]) => {
    switch (type) {
      case "drop":
        return "#ef4444";
      case "break":
        return "#3b82f6";
      case "loud":
        return "#f97316";
      case "quiet":
        return "#8b5cf6";
      default:
        return "var(--theme-primary)";
    }
  };

  return (
    <div className="relative h-3 mt-2 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.05)" }}>
      {cuePoints.map((cue, index) => {
        const position = (cue.time / duration) * 100;
        const color = getCueColor(cue.type);

        return (
          <motion.button
            key={`${cue.type}-${cue.time}`}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            onClick={() => onSeek(cue.time)}
            className="absolute top-0 w-2 h-full rounded-full cursor-pointer hover:scale-y-150 transition-transform"
            style={{
              left: `calc(${position}% - 4px)`,
              backgroundColor: color,
              boxShadow: `0 0 8px ${color}`,
            }}
            title={`${cue.label} - ${formatTime(cue.time)}`}
          />
        );
      })}
    </div>
  );
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

