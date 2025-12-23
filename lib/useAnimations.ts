"use client";

import { useEffect, useMemo, useState } from "react";

import { useApp } from "./store";

/**
 * Hook to determine if animations should be enabled based on:
 * 1. User's animation settings in the profile
 * 2. System's reduced motion preference (when "Respect System Preference" is enabled)
 *
 * Usage:
 * const { shouldAnimate, prefersReducedMotion } = useAnimations();
 *
 * // In component:
 * {shouldAnimate ? (
 *   <motion.div animate={{ scale: [1, 1.1, 1] }} />
 * ) : (
 *   <div />
 * )}
 */
export function useAnimations() {
  const { profile } = useApp();

  // Initialize state with lazy initializer to avoid setState in effect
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

  const animationSettings = profile.animations || { enabled: true, reducedMotion: false };

  // Calculate if animations should be shown
  const shouldAnimate = useMemo(() => {
    // If animations are disabled in settings, don't animate
    if (!animationSettings.enabled) {
      return false;
    }

    // If "Respect System Preference" is enabled and system has reduced motion, don't animate
    if (animationSettings.reducedMotion && prefersReducedMotion) {
      return false;
    }

    return true;
  }, [animationSettings.enabled, animationSettings.reducedMotion, prefersReducedMotion]);

  return {
    shouldAnimate,
    prefersReducedMotion,
    animationsEnabled: animationSettings.enabled,
    respectSystemPreference: animationSettings.reducedMotion,
  };
}

/**
 * Utility to get animation props based on settings
 * Returns empty object when animations are disabled
 */
export function getAnimationProps<T extends object>(
  shouldAnimate: boolean,
  animateProps: T
): T | Record<string, never> {
  return shouldAnimate ? animateProps : {};
}
