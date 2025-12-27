"use client";

import { motion } from "framer-motion";

import type { SmartPlaySettings } from "@/lib/store";

interface SmartPlayStatusBarProps {
  active: boolean;
  currentSectionIndex: number;
  settings: SmartPlaySettings;
}

export function SmartPlayStatusBar({
  active,
  currentSectionIndex,
  settings,
}: SmartPlayStatusBarProps) {
  const progressPercentage = ((currentSectionIndex + 1) / settings.timestamps.length) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="group relative overflow-hidden border-b border-white/5 bg-[#0f0f0f] px-6 py-3 lg:px-8"
      role="status"
      aria-live="polite"
      aria-label={
        active
          ? `Smart Play active, clip ${currentSectionIndex + 1} of ${settings.timestamps.length}`
          : "Smart Play ready"
      }
    >
      {/* Subtle Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-r from-[rgb(var(--theme-primary-rgb)_/_0.05)] to-transparent opacity-50 transition-opacity duration-700 group-hover:opacity-100" />

      {/* Progress Line at Bottom */}
      {active && (
        <div
          className="absolute bottom-0 left-0 h-[1px] bg-theme-primary shadow-[0_0_15px_var(--theme-primary)]"
          style={{ width: `${progressPercentage}%` }}
        />
      )}

      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Animated Dot */}
          <div className="relative">
            <div
              className={`h-2 w-2 rounded-full ${
                active ? "bg-theme-primary shadow-[0_0_10px_var(--theme-primary)]" : "bg-white/30"
              } ${active ? "animate-pulse" : ""}`}
            />
            {active && (
              <div className="absolute inset-0 animate-ping rounded-full bg-theme-primary opacity-20" />
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`text-sm font-medium tracking-wide ${
                active ? "text-white" : "text-white/50"
              }`}
            >
              {active ? "Smart Play" : "Smart Play"}
            </span>
            <span className="text-sm text-gray-600">•</span>
            <span className="font-mono text-sm text-gray-400">
              {settings.duration}s × {settings.timestamps.length} sections
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {active && (
            <>
              {/* Section Indicators */}
              <div className="flex gap-2">
                {settings.timestamps.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === currentSectionIndex
                        ? "w-6 bg-theme-primary shadow-[0_0_8px_rgba(var(--theme-primary-rgb),0.4)]"
                        : idx < currentSectionIndex
                          ? "w-2 bg-gray-700"
                          : "w-2 bg-gray-800 hover:bg-gray-700"
                    }`}
                  />
                ))}
              </div>

              {/* Step Counter */}
              <span className="rounded border border-white/5 bg-white/5 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                STEP {currentSectionIndex + 1}/{settings.timestamps.length}
              </span>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
