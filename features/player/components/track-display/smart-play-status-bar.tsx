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
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className={`border-b px-4 py-3 ${
        active ? "bg-theme-primary-8 border-theme-primary-20" : "bg-white/5 border-theme"
      }`}
      role="status"
      aria-live="polite"
      aria-label={
        active
          ? `Smart Play active, clip ${currentSectionIndex + 1} of ${settings.timestamps.length}`
          : "Smart Play ready"
      }
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`h-2 w-2 rounded-full ${active ? "bg-theme-primary-solid" : "bg-white/30"}`}
          />
          <div>
            <span
              className={`text-sm font-semibold ${active ? "text-theme-primary" : "text-white/50"}`}
            >
              {active ? "Smart Play Active" : "Smart Play"}
            </span>
            <span className="ml-2 text-xs text-theme-muted">
              {settings.duration}s × {settings.timestamps.length} sections
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {active && (
            <>
              <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
                {settings.timestamps.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 w-1.5 rounded-full transition-colors ${
                      idx <= currentSectionIndex
                        ? "opacity-90 bg-theme-primary-solid"
                        : "bg-white/15 opacity-30"
                    }`}
                  />
                ))}
              </div>
              <div className="rounded bg-white/10 px-2.5 py-0.5 text-xs font-medium tabular-nums text-white/70">
                {currentSectionIndex + 1}/{settings.timestamps.length}
              </div>
            </>
          )}
        </div>
      </div>
      {active && (
        <div className="mt-2">
          <div className="h-0.5 overflow-hidden rounded-full bg-white/5">
            <motion.div
              className="h-full rounded-full opacity-60 bg-theme-primary-solid"
              initial={{ width: "0%" }}
              animate={{
                width: `${((currentSectionIndex + 1) / settings.timestamps.length) * 100}%`,
              }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}
