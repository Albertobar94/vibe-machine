"use client";

import { memo, useCallback, useMemo } from "react";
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

export const CuePointsBar = memo(function CuePointsBar({ cuePoints, duration, onSeek }: CuePointsProps) {
  if (cuePoints.length === 0 || duration <= 0) return null;

  return (
    <div className="mt-4">
      <p className="text-xs mb-2 flex items-center gap-1 text-white/50">
        <span className="opacity-60">⚡</span>
        Jump to section
      </p>
      <div className="flex flex-wrap gap-2">
        {cuePoints.map((cue, index) => (
          <CueButton
            key={`${cue.type}-${cue.time}`}
            cue={cue}
            index={index}
            onSeek={onSeek}
          />
        ))}
      </div>
    </div>
  );
});

interface CueButtonProps {
  cue: CuePoint;
  index: number;
  onSeek: (time: number) => void;
}

const CueButton = memo(function CueButton({ cue, index, onSeek }: CueButtonProps) {
  const handleClick = useCallback(() => onSeek(cue.time), [onSeek, cue.time]);
  const formattedTime = useMemo(() => formatTime(cue.time), [cue.time]);

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.03 }}
      onClick={handleClick}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all bg-white/5 text-white/70 border border-white/10 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/20"
      title={`Jump to ${formattedTime}`}
      aria-label={`Jump to ${cue.label} at ${formattedTime}`}
    >
      <span className="text-sm opacity-60">{CUE_ICONS[cue.type]}</span>
      <span>{cue.label}</span>
      <span className="opacity-50 font-mono text-[10px]">{formattedTime}</span>
    </motion.button>
  );
});
