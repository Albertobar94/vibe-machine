"use client";

import { motion } from "framer-motion";
import type { CuePoint, CueType } from "@/lib/audio-analyzer";
import { formatTime } from "@/lib/audio-analyzer";

interface CuePointsProps {
  cuePoints: CuePoint[];
  duration: number;
  onSeek: (time: number) => void;
}

const CUE_ICONS: Record<CueType, string> = {
  intro: "🎬",
  break: "💨",
  buildup: "📈",
  drop: "💥",
  outro: "🎭",
  quiet: "🔇",
  loud: "🔊",
};

export function CuePointsBar({ cuePoints, duration, onSeek }: CuePointsProps) {
  if (cuePoints.length === 0 || duration <= 0) return null;

  return (
    <div className="mt-4">
      <p className="text-xs text-theme-muted mb-2 flex items-center gap-1">
        <span style={{ color: "var(--theme-primary)" }}>⚡</span>
        Jump to section
      </p>
      <div className="flex flex-wrap gap-2">
        {cuePoints.map((cue, index) => (
          <motion.button
            key={`${cue.type}-${cue.time}`}
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: index * 0.05, type: "spring", stiffness: 300 }}
            onClick={() => onSeek(cue.time)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all hover:scale-105 active:scale-95 focus:outline-none focus:ring-2"
            style={{
              backgroundColor: cue.color,
              color: "#000",
              boxShadow: `0 2px 8px ${cue.color}50`,
              "--tw-ring-color": cue.color,
            } as React.CSSProperties}
            title={`Jump to ${formatTime(cue.time)}`}
            aria-label={`Jump to ${cue.label} at ${formatTime(cue.time)}`}
          >
            <span className="text-sm">{CUE_ICONS[cue.type]}</span>
            <span>{cue.label}</span>
            <span className="opacity-70 font-mono text-[10px]">{formatTime(cue.time)}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
