"use client";

import { useRef, useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";

interface SeekableProgressProps {
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  isPlaying: boolean;
  isLoaded?: boolean;
}

export function SeekableProgress({
  currentTime,
  duration,
  onSeek,
  isPlaying,
  isLoaded = true,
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

  // Handle global mouse up and mouse move for dragging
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

  // Generate waveform bars with consistent pattern
  const barCount = 50;
  const bars = Array.from({ length: barCount }).map((_, i) => {
    const seed = Math.sin(i * 0.5) * 0.5 + Math.sin(i * 0.3) * 0.3 + Math.sin(i * 0.7) * 0.2;
    const height = 25 + seed * 45 + Math.sin(i * 0.2) * 25;
    return Math.max(12, Math.min(80, height));
  });

  return (
    <div className="space-y-3">
      {/* Waveform Container */}
      <div
        ref={containerRef}
        className={`relative h-16 rounded-xl overflow-hidden transition-opacity ${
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
          const step = duration * 0.05; // 5% of duration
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
                    : "rgba(255,255,255,0.15)",
                }}
                initial={false}
              />
            );
          })}
        </div>

        {/* Playhead */}
        {duration > 0 && (
          <motion.div
            className="absolute top-1 bottom-1 w-1 rounded-full z-10"
            style={{
              left: `calc(${progress}% - 2px)`,
              backgroundColor: "var(--theme-primary)",
              boxShadow: `0 0 12px rgba(var(--theme-primary-rgb), 0.6)`,
            }}
            animate={isPlaying ? { opacity: [1, 0.5, 1] } : { opacity: 1 }}
            transition={isPlaying ? { duration: 0.8, repeat: Infinity } : {}}
          />
        )}

        {/* Hover Tooltip */}
        {(isHovering || isDragging) && duration > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute -top-10 px-3 py-1.5 rounded-lg text-sm font-mono font-bold pointer-events-none z-20"
            style={{
              left: `${hoverPosition}%`,
              transform: "translateX(-50%)",
              backgroundColor: "var(--theme-primary)",
              color: "#000",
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
      <div className="flex justify-between items-center text-sm font-mono px-1">
        <span
          className="tabular-nums font-bold text-base"
          style={{ color: "var(--theme-primary)" }}
        >
          {formatTime(currentTime)}
        </span>
        <span className="text-theme-muted tabular-nums">{formatTime(duration)}</span>
      </div>
    </div>
  );
}
