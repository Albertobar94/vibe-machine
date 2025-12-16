"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import type { CuePoint } from "@/lib/audio-analyzer";

interface SeekableProgressProps {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  isPlaying: boolean;
  isLoaded?: boolean;
  cuePoints?: CuePoint[];
}

export function SeekableProgress({
  currentTime,
  duration,
  onSeek,
  isPlaying,
  isLoaded = true,
  cuePoints = [],
}: SeekableProgressProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [hoverPosition, setHoverPosition] = useState(0);
  const [hoverTime, setHoverTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const calculateTimeFromPosition = useCallback(
    (clientX: number): { percentage: number; time: number } | null => {
      if (!containerRef.current || duration <= 0) return null;

      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
      const time = (percentage / 100) * duration;

      return { percentage, time };
    },
    [duration]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const result = calculateTimeFromPosition(e.clientX);
      if (result) {
        setHoverPosition(result.percentage);
        setHoverTime(result.time);

        if (isDragging) {
          onSeek(result.time);
        }
      }
    },
    [calculateTimeFromPosition, isDragging, onSeek]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!isLoaded || duration <= 0) return;
      e.preventDefault();
      setIsDragging(true);

      const result = calculateTimeFromPosition(e.clientX);
      if (result) {
        onSeek(result.time);
      }
    },
    [calculateTimeFromPosition, onSeek, isLoaded, duration]
  );

  useEffect(() => {
    const handleGlobalMouseUp = () => {
      setIsDragging(false);
    };

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const result = calculateTimeFromPosition(e.clientX);
        if (result) {
          setHoverPosition(result.percentage);
          setHoverTime(result.time);
          onSeek(result.time);
        }
      }
    };

    if (isDragging) {
      window.addEventListener("mouseup", handleGlobalMouseUp);
      window.addEventListener("mousemove", handleGlobalMouseMove);
    }

    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
      window.removeEventListener("mousemove", handleGlobalMouseMove);
    };
  }, [isDragging, calculateTimeFromPosition, onSeek]);

  const handleMouseLeave = useCallback(() => {
    if (!isDragging) {
      setIsHovering(false);
    }
  }, [isDragging]);

  const formatTime = (seconds: number): string => {
    if (!isFinite(seconds) || isNaN(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Generate waveform bars
  const barCount = 60;
  const bars = Array.from({ length: barCount }).map((_, i) => {
    const seed = Math.sin(i * 0.5) * 0.5 + Math.sin(i * 0.3) * 0.3 + Math.sin(i * 0.7) * 0.2;
    const height = 25 + seed * 45 + Math.sin(i * 0.2) * 25;
    return Math.max(12, Math.min(80, height));
  });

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
    <div className="space-y-3">
      {/* Waveform Container */}
      <div
        ref={containerRef}
        className={`relative h-20 rounded-xl overflow-hidden transition-opacity ${
          isLoaded ? "cursor-pointer" : "cursor-not-allowed opacity-50"
        }`}
        style={{ backgroundColor: "rgba(255,255,255,0.03)" }}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={handleMouseLeave}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        role="slider"
        aria-label="Track progress"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
        aria-disabled={!isLoaded}
        tabIndex={isLoaded ? 0 : -1}
        onKeyDown={(e) => {
          if (!isLoaded || duration <= 0) return;
          const step = duration * 0.05;
          if (e.key === "ArrowRight") {
            e.preventDefault();
            onSeek(Math.min(duration, currentTime + step));
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            onSeek(Math.max(0, currentTime - step));
          }
        }}
      >
        {/* Waveform Bars */}
        <div className="absolute inset-0 flex items-center gap-[2px] px-2">
          {bars.map((height, i) => {
            const barProgress = ((i + 0.5) / barCount) * 100;
            const isActive = barProgress <= progress;
            const isHovered = (isHovering || isDragging) && barProgress <= hoverPosition && !isActive;

            return (
              <motion.div
                key={i}
                className="flex-1 rounded-sm transition-colors duration-75"
                style={{
                  height: `${height}%`,
                  backgroundColor: isActive
                    ? "var(--theme-primary)"
                    : isHovered
                    ? "rgba(var(--theme-primary-rgb), 0.4)"
                    : "rgba(255,255,255,0.12)",
                }}
                initial={false}
              />
            );
          })}
        </div>

        {/* Cue Point Markers on waveform */}
        {cuePoints.map((cue, index) => {
          const position = (cue.time / duration) * 100;
          const color = getCueColor(cue.type);

          return (
            <motion.div
              key={`cue-${cue.type}-${cue.time}`}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              className="absolute top-1 bottom-1 w-1 rounded-full cursor-pointer hover:w-2 transition-all z-10"
              style={{
                left: `calc(${position}% - 2px)`,
                backgroundColor: color,
                boxShadow: `0 0 8px ${color}`,
              }}
              onClick={(e) => {
                e.stopPropagation();
                onSeek(cue.time);
              }}
              title={`${cue.label} - Click to jump`}
            />
          );
        })}

        {/* Playhead */}
        {duration > 0 && (
          <motion.div
            className="absolute top-1 bottom-1 w-1.5 rounded-full z-20"
            style={{
              left: `calc(${progress}% - 3px)`,
              backgroundColor: "#fff",
              boxShadow: `0 0 15px rgba(255,255,255,0.8)`,
            }}
            animate={isPlaying ? { opacity: [1, 0.6, 1] } : { opacity: 1 }}
            transition={isPlaying ? { duration: 0.8, repeat: Infinity } : {}}
          />
        )}

        {/* Hover Tooltip */}
        {(isHovering || isDragging) && duration > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute -top-12 px-4 py-2 rounded-xl text-sm font-mono font-bold pointer-events-none z-30"
            style={{
              left: `${hoverPosition}%`,
              transform: "translateX(-50%)",
              backgroundColor: "var(--theme-primary)",
              color: "#000",
              boxShadow: "0 4px 15px rgba(var(--theme-primary-rgb), 0.4)",
            }}
          >
            {formatTime(hoverTime)}
          </motion.div>
        )}

        {/* Hover Line */}
        {(isHovering || isDragging) && duration > 0 && (
          <div
            className="absolute top-0 bottom-0 w-px pointer-events-none z-10"
            style={{
              left: `${hoverPosition}%`,
              backgroundColor: "rgba(var(--theme-primary-rgb), 0.6)",
            }}
          />
        )}

        {/* Loading overlay */}
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm text-theme-muted">Loading...</span>
          </div>
        )}
      </div>

      {/* Time Display */}
      <div className="flex justify-between items-center text-base font-mono px-1">
        <span className="tabular-nums font-bold text-lg" style={{ color: "var(--theme-primary)" }}>
          {formatTime(currentTime)}
        </span>
        <span className="text-theme-muted tabular-nums">{formatTime(duration)}</span>
      </div>
    </div>
  );
}
