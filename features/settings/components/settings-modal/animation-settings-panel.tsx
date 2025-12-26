"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import { AnimationSettings } from "@/lib/store";
import { cn } from "@/lib/utils";

interface AnimationSettingsPanelProps {
  settings: AnimationSettings;
  onUpdate: (settings: AnimationSettings) => void;
}

export function AnimationSettingsPanel({ settings, onUpdate }: AnimationSettingsPanelProps) {
  // Initialize with lazy initializer to avoid setState in effect
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  // Listen for changes to system reduced motion preference
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const handleAnimationsToggle = () => {
    onUpdate({ ...settings, enabled: !settings.enabled });
  };

  const handleReducedMotionToggle = () => {
    onUpdate({ ...settings, reducedMotion: !settings.reducedMotion });
  };

  return (
    <div className="space-y-6">
      {/* Description */}
      <div>
        <h3 className="mb-2 text-lg font-bold text-theme-primary">Animation Settings</h3>
        <p className="text-sm text-theme-muted">
          Control animation behavior throughout the app. Disabling animations can improve
          performance on older devices and reduce visual distractions.
        </p>
      </div>

      {/* Animations Toggle */}
      <div className="rounded-xl border bg-white/[0.03] p-5 border-theme">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h4 className="text-sm font-bold text-theme">Enable Animations</h4>
            <p className="mt-1 text-xs text-theme-muted">
              {settings.enabled
                ? "Animations are enabled for smooth transitions"
                : "Animations are disabled for better performance"}
            </p>
          </div>
          <button
            onClick={handleAnimationsToggle}
            className={cn(
              "relative inline-flex h-6 w-11 items-center rounded-full ring-theme-primary transition-colors focus:outline-none focus:ring-2",
              settings.enabled ? "bg-theme-primary-solid" : "bg-gray-600"
            )}
            role="switch"
            aria-checked={settings.enabled}
            aria-label="Toggle animations"
            data-testid="animations-toggle"
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                settings.enabled ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </div>

      {/* Reduced Motion Toggle */}
      <div className="rounded-xl border bg-white/[0.03] p-5 border-theme">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h4 className="text-sm font-bold text-theme">Respect System Preference</h4>
            <p className="mt-1 text-xs text-theme-muted">
              {settings.reducedMotion
                ? "Following system's reduced motion preference"
                : "Ignoring system's reduced motion preference"}
            </p>
            {prefersReducedMotion && (
              <p className="mt-2 text-xs text-theme-primary">
                ⚡ Your system has reduced motion enabled
              </p>
            )}
          </div>
          <button
            onClick={handleReducedMotionToggle}
            className={cn(
              "relative inline-flex h-6 w-11 items-center rounded-full ring-theme-primary transition-colors focus:outline-none focus:ring-2",
              settings.reducedMotion ? "bg-theme-primary-solid" : "bg-gray-600"
            )}
            role="switch"
            aria-checked={settings.reducedMotion}
            aria-label="Toggle reduced motion preference"
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                settings.reducedMotion ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </div>

      {/* Animation Preview */}
      <div className="rounded-xl border bg-white/[0.03] p-5 border-theme">
        <h4 className="mb-3 text-sm font-bold text-theme">Preview</h4>
        <div className="flex items-center gap-4">
          {settings.enabled && !settings.reducedMotion && !prefersReducedMotion ? (
            <>
              <motion.div
                className="h-12 w-12 rounded-lg bg-theme-primary-solid"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.div
                className="h-12 w-12 rounded-lg bg-theme-secondary"
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              />
              <motion.div
                className="h-12 w-12 rounded-lg bg-theme-success"
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
            </>
          ) : (
            <>
              <div className="h-12 w-12 rounded-lg bg-theme-primary-solid" />
              <div className="h-12 w-12 rounded-lg bg-theme-secondary" />
              <div className="h-12 w-12 rounded-lg bg-theme-success" />
            </>
          )}
          <span className="ml-2 text-xs text-theme-muted">
            {settings.enabled && !settings.reducedMotion && !prefersReducedMotion
              ? "Animations active"
              : "Animations disabled"}
          </span>
        </div>
      </div>

      {/* Info Box */}
      <div className="border-theme-primary/20 rounded-xl border bg-theme-primary/10 p-5 text-sm">
        <p className="text-theme">
          <strong className="text-theme-primary">💡 Accessibility:</strong>{" "}
          <span className="text-theme-muted">
            Reducing motion can help users who are sensitive to movement or have vestibular
            disorders. The app will automatically respect your system's accessibility settings when
            "Respect System Preference" is enabled.
          </span>
        </p>
      </div>
    </div>
  );
}
