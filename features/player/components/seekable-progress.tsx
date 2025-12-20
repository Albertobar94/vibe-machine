"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import type { CuePoint, FrequencyBand } from "@/lib/audio-analyzer";

interface SeekableProgressProps {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  isPlaying: boolean;
  isLoaded?: boolean;
  cuePoints?: CuePoint[];
  waveformPeaks?: number[]; // Real waveform data
  frequencyData?: FrequencyBand[]; // Frequency analysis for coloring
}

export function SeekableProgress({
  currentTime,
  duration,
  onSeek,
  isPlaying,
  isLoaded = true,
  cuePoints = [],
  waveformPeaks,
  frequencyData,
}: SeekableProgressProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [hoverPosition, setHoverPosition] = useState(0);
  const [hoverTime, setHoverTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Use real waveform data or generate placeholder
  const barCount = waveformPeaks ? waveformPeaks.length : 100;
  const bars = waveformPeaks || Array.from({ length: barCount }).map((_, i) => {
    const seed = Math.sin(i * 0.5) * 0.5 + Math.sin(i * 0.3) * 0.3 + Math.sin(i * 0.7) * 0.2;
    return Math.max(0.1, Math.min(1, 0.3 + seed * 0.5 + Math.sin(i * 0.2) * 0.2));
  });

  // Get color based on dominant frequency (Rekordbox-style)
  const getFrequencyColor = (freqBand: FrequencyBand | undefined, isActive: boolean): string => {
    if (!freqBand) {
      return isActive ? "var(--theme-primary)" : "rgba(255,255,255,0.15)";
    }

    // Find dominant frequency
    const { bass, midLow, mid, midHigh, high } = freqBand;
    const max = Math.max(bass, midLow, mid, midHigh, high);

    let color: string;
    if (bass === max) {
      color = isActive ? "#ef4444" : "rgba(239, 68, 68, 0.3)"; // Red for bass
    } else if (midLow === max) {
      color = isActive ? "#f97316" : "rgba(249, 115, 22, 0.3)"; // Orange for mid-low
    } else if (mid === max) {
      color = isActive ? "#eab308" : "rgba(234, 179, 8, 0.3)"; // Yellow for mid
    } else if (midHigh === max) {
      color = isActive ? "#22c55e" : "rgba(34, 197, 94, 0.3)"; // Green for mid-high
    } else {
      color = isActive ? "#3b82f6" : "rgba(59, 130, 246, 0.3)"; // Blue for high
    }

    return color;
  };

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

  return (
    <div className="space-y-3">
      {/* Waveform Container */}
      <div
        ref={containerRef}
        className={`relative h-16 lg:h-20 rounded-xl overflow-hidden transition-opacity ${
          isLoaded ? "cursor-pointer" : "cursor-not-allowed opacity-50"
        }`}
        style={{ backgroundColor: "rgba(255,255,255,0.02)" }}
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
        {/* Waveform Visualization */}
        <div className="absolute inset-0 flex items-center gap-px px-1">
          {bars.map((height, i) => {
            const barProgress = ((i + 0.5) / bars.length) * 100;
            const isActive = barProgress <= progress;
            const isHovered = (isHovering || isDragging) && barProgress <= hoverPosition && !isActive;
            
            // Height ranges from 15% to 75% (reduced from 95% for better dynamics visibility)
            const barHeight = 15 + height * 60;

            // Get frequency data for this bar if available
            const freqIndex = frequencyData && frequencyData.length > 0 
              ? Math.floor((i / bars.length) * frequencyData.length)
              : undefined;
            const freqBand = freqIndex !== undefined ? frequencyData?.[freqIndex] : undefined;

            return (
              <div
                key={i}
                className="flex-1 rounded-sm transition-colors duration-75"
                style={{
                  height: `${barHeight}%`,
                  backgroundColor: isHovered
                    ? "rgba(var(--theme-primary-rgb), 0.4)"
                    : getFrequencyColor(freqBand, isActive),
                  opacity: isActive ? 1 : 0.8,
                }}
              />
            );
          })}
        </div>

        {/* Cue Point Markers */}
        {cuePoints.map((cue, index) => {
          const position = (cue.time / duration) * 100;

          return (
            <motion.div
              key={`cue-${cue.type}-${cue.time}`}
              initial={{ opacity: 0, scaleY: 0 }}
              animate={{ opacity: 1, scaleY: 1 }}
              transition={{ delay: index * 0.08, duration: 0.3 }}
              className="absolute top-0 bottom-0 cursor-pointer group z-10"
              style={{ left: `calc(${position}% - 1px)` }}
              onClick={(e) => {
                e.stopPropagation();
                onSeek(cue.time);
              }}
              title={`${cue.label} - ${formatTime(cue.time)}`}
            >
              {/* Cue line */}
              <div
                className="w-0.5 h-full group-hover:w-1 transition-all"
                style={{
                  backgroundColor: cue.color,
                  boxShadow: `0 0 8px ${cue.color}`,
                }}
              />
              {/* Cue label - show on hover */}
              <div
                className="absolute top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded text-[9px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none"
                style={{
                  backgroundColor: cue.color,
                  color: "#000",
                }}
              >
                {cue.label}
              </div>
            </motion.div>
          );
        })}

        {/* Playhead */}
        {duration > 0 && (
          <motion.div
            className="absolute top-0 bottom-0 w-1 rounded-full z-20"
            style={{
              left: `calc(${progress}% - 2px)`,
              backgroundColor: "#fff",
              boxShadow: `0 0 12px rgba(255,255,255,0.9)`,
            }}
            animate={isPlaying ? { opacity: [1, 0.7, 1] } : { opacity: 1 }}
            transition={isPlaying ? { duration: 0.6, repeat: Infinity } : {}}
          />
        )}

        {/* Hover Tooltip */}
        {(isHovering || isDragging) && duration > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute -top-10 px-3 py-1.5 rounded-lg text-sm font-mono font-bold pointer-events-none z-30"
            style={{
              left: `${hoverPosition}%`,
              transform: "translateX(-50%)",
              backgroundColor: "var(--theme-primary)",
              color: "#000",
              boxShadow: "0 4px 12px rgba(var(--theme-primary-rgb), 0.5)",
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
              backgroundColor: "rgba(255,255,255,0.4)",
            }}
          />
        )}

        {/* Loading overlay */}
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <span className="text-sm text-theme-muted">Loading waveform...</span>
          </div>
        )}
      </div>

      {/* Time Display */}
      <div className="flex justify-between items-center text-base font-mono px-1">
        <span 
          key={`current-time-${Math.floor(currentTime)}`}
          className="tabular-nums font-bold text-lg" 
          style={{ color: "var(--theme-primary)" }}
        >
          {formatTime(currentTime)}
        </span>
        <span className="text-theme-muted tabular-nums">{formatTime(duration)}</span>
      </div>
    </div>
  );
}
