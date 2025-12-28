"use client";

import { motion } from "framer-motion";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { cn, formatTime } from "@/lib/utils";

/**
 * FrequencyBand type for audio analysis coloring
 */
interface FrequencyBand {
  bass: number;
  midLow: number;
  mid: number;
  midHigh: number;
  high: number;
}

interface SeekableProgressProps {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  isPlaying: boolean;
  isLoaded?: boolean;
  waveformPeaks?: number[]; // Real waveform data
  frequencyData?: FrequencyBand[]; // Frequency analysis for coloring
}

// Generate mock frequency data based on amplitude
const generateFrequencyFromAmplitude = (height: number): FrequencyBand => {
  // Simulate frequency distribution based on amplitude
  // Lower amplitude = more bass, higher = more highs
  return {
    bass: height < 0.4 ? 0.8 : 0.2,
    midLow: height >= 0.3 && height < 0.6 ? 0.7 : 0.3,
    mid: height >= 0.5 && height < 0.75 ? 0.8 : 0.3,
    midHigh: height >= 0.6 && height < 0.85 ? 0.7 : 0.25,
    high: height >= 0.75 ? 0.9 : 0.2,
  };
};

export function SeekableProgress({
  currentTime,
  duration,
  onSeek,
  isPlaying,
  isLoaded = true,
  waveformPeaks,
  frequencyData,
}: SeekableProgressProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [hoverPosition, setHoverPosition] = useState(0);
  const [hoverTime, setHoverTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  // Use real waveform data or generate placeholder with song-like structure
  const barCount = waveformPeaks ? waveformPeaks.length : 200;
  const bars = useMemo(
    () =>
      waveformPeaks ||
      Array.from({ length: barCount }).map((_, i) => {
        // Simulate a song structure: Intro -> Build -> Drop -> Break -> Drop -> Outro
        const position = i / barCount;
        let baseAmplitude = 0.3;

        // Structure simulation
        if (position > 0.1 && position < 0.3) baseAmplitude = 0.6; // Build
        if (position >= 0.3 && position < 0.45) baseAmplitude = 0.9; // Drop 1
        if (position >= 0.45 && position < 0.6) baseAmplitude = 0.4; // Break
        if (position >= 0.6 && position < 0.85) baseAmplitude = 0.95; // Drop 2
        if (position >= 0.85) baseAmplitude = 0.2; // Outro

        // Use deterministic noise based on index (seeded pseudo-random)
        const seed = Math.sin(i * 0.5) * 0.5 + Math.sin(i * 0.3) * 0.3 + Math.sin(i * 0.7) * 0.2;
        const noise = Math.abs(seed) * 0.3;
        const sign = Math.sin(i * 1.7) > 0 ? 1 : -1;
        return Math.min(1, Math.max(0.1, baseAmplitude + noise * sign));
      }),
    [waveformPeaks, barCount]
  );

  // Generate frequency data for each bar if not provided
  const generatedFrequencyData = useMemo(
    () =>
      frequencyData ? frequencyData : bars.map((height) => generateFrequencyFromAmplitude(height)),
    [frequencyData, bars]
  );

  // Get color based on dominant frequency and height (with white peaks)
  const getFrequencyColor = (
    freqBand: FrequencyBand,
    isActive: boolean,
    height: number
  ): string => {
    // White for peaks (height > 0.9)
    if (height > 0.9) {
      return isActive ? "#ffffff" : "rgba(255, 255, 255, 0.4)";
    }

    // Find dominant frequency
    const { bass, midLow, mid, midHigh, high } = freqBand;
    const max = Math.max(bass, midLow, mid, midHigh, high);

    // Red for bass, green for mids, blue for highs
    if (bass === max) {
      return isActive ? "#ef4444" : "rgba(239, 68, 68, 0.3)"; // Red for bass
    } else if (mid === max || midLow === max) {
      return isActive ? "#22c55e" : "rgba(34, 197, 94, 0.3)"; // Green for mids
    } else if (high === max || midHigh === max) {
      return isActive ? "#3b82f6" : "rgba(59, 130, 246, 0.3)"; // Blue for highs
    }

    return isActive ? "#22c55e" : "rgba(34, 197, 94, 0.3)";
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

  return (
    <div className="w-full space-y-2">
      {/* Waveform Container */}
      <div
        ref={containerRef}
        className={cn(
          "group relative h-20 cursor-crosshair select-none overflow-hidden rounded-lg border border-white/5 bg-[#0a0a0a]",
          !isLoaded && "cursor-not-allowed opacity-50"
        )}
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
        data-testid="progress-bar"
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
        {/* Grid Background */}
        <div className="pointer-events-none absolute inset-0 opacity-20">
          {/* Vertical Time Lines every 10% */}
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="absolute bottom-0 top-0 w-px bg-white/30"
              style={{ left: `${(i + 1) * 10}%` }}
            />
          ))}
          {/* Horizontal Center Line */}
          <div className="absolute left-0 right-0 top-1/2 h-px bg-white/30" />
        </div>

        {/* Waveform Visualization */}
        <div className="absolute inset-0 flex items-center justify-between gap-[1px] px-1">
          {bars.map((height, i) => {
            const barProgress = ((i + 0.5) / bars.length) * 100;
            const isActive = barProgress <= progress;
            const isHovered =
              (isHovering || isDragging) && barProgress <= hoverPosition && !isActive;

            // Height ranges from 15% to 100%
            const barHeight = 15 + height * 85;

            // Get frequency data for this bar
            const freqBand = generatedFrequencyData[i];

            return (
              <div
                key={i}
                className="w-full rounded-full transition-colors duration-75"
                style={{
                  height: `${barHeight}%`,
                  backgroundColor: isHovered
                    ? "rgba(var(--theme-primary-rgb), 0.4)"
                    : getFrequencyColor(freqBand, isActive, height),
                  opacity: isActive ? 1 : 0.8,
                  filter: isActive ? "none" : "grayscale(0%)",
                }}
              />
            );
          })}
        </div>

        {/* Progress Overlay (Gradient for depth) */}
        <div
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          style={{
            background: `linear-gradient(90deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) ${progress}%, rgba(0,0,0,0) 100%)`,
          }}
        />

        {/* Playhead with triangular handles */}
        {duration > 0 && (
          <motion.div
            className="absolute bottom-0 top-0 z-20 w-[2px] bg-white shadow-[0_0_10px_rgba(255,255,255,0.5)]"
            style={{ left: `${progress}%` }}
            animate={isPlaying ? { opacity: [1, 0.7, 1] } : { opacity: 1 }}
            transition={isPlaying ? { duration: 0.6, repeat: Infinity } : {}}
          >
            {/* Top triangle handle */}
            <div className="absolute -top-1 h-0 w-0 -translate-x-1/2 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent border-t-white" />
            {/* Bottom triangle handle */}
            <div className="absolute -bottom-1 h-0 w-0 -translate-x-1/2 border-b-[8px] border-l-[6px] border-r-[6px] border-b-white border-l-transparent border-r-transparent" />
          </motion.div>
        )}

        {/* Hover Tooltip */}
        {(isHovering || isDragging) && duration > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-none absolute top-2 z-40 rounded border border-white/10 bg-black/90 px-2 py-1 font-mono text-[10px] font-medium text-white backdrop-blur-sm"
            style={{
              left: `${hoverPosition}%`,
              transform: "translateX(10px)",
            }}
          >
            {formatTime(hoverTime)}
          </motion.div>
        )}

        {/* Hover Line */}
        {(isHovering || isDragging) && duration > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute bottom-0 top-0 z-30 w-[1px] bg-white/50"
            style={{ left: `${hoverPosition}%` }}
          />
        )}

        {/* Loading overlay */}
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <span className="text-sm text-theme-muted">Loading waveform...</span>
          </div>
        )}

        {/* Beta Badge */}
        <div className="absolute right-0 top-0 z-30 rounded bg-amber-500/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-black">
          Beta
        </div>
      </div>

      {/* Time Labels */}
      <div className="flex justify-between px-1 font-mono text-[10px] font-medium text-gray-500">
        <span>{formatTime(0)}</span>
        <span className="hidden sm:inline">{formatTime(duration * 0.25)}</span>
        <span className="hidden sm:inline">{formatTime(duration * 0.5)}</span>
        <span className="hidden sm:inline">{formatTime(duration * 0.75)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  );
}
