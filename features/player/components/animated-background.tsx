"use client";

import { AnimatePresence, motion } from "framer-motion";
import React, { useEffect, useState } from "react";

interface AnimatedBackgroundProps {
  artworkUrl?: string | null;
}

export function AnimatedBackground({ artworkUrl }: AnimatedBackgroundProps) {
  const [gradientPosition, setGradientPosition] = useState(0);

  // Initialize with lazy initializer to avoid setState in effect
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  // Listen for changes to reduced motion preference
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Animate gradient position for generic background - use requestAnimationFrame for better performance
  useEffect(() => {
    if (prefersReducedMotion) return;

    let rafId: number | null = null;
    let lastUpdate = 0;
    const updateInterval = 100; // Update every 100ms instead of 50ms

    const animate = (timestamp: number) => {
      if (timestamp - lastUpdate >= updateInterval) {
        lastUpdate = timestamp;
        setGradientPosition((prev) => (prev + 1) % 360); // Slower rotation (1deg instead of 2deg)
      }
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [prefersReducedMotion]);

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden"
      role="presentation"
      aria-hidden="true"
      aria-label="Animated background decoration"
    >
      <AnimatePresence mode="wait">
        {artworkUrl ? (
          // Artwork-based background
          <motion.div
            key={artworkUrl}
            initial={{ opacity: 0, scale: 1.2 }}
            animate={{ opacity: 1, scale: 1.1 }}
            exit={{ opacity: 0, scale: 1 }}
            transition={{ duration: 1, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            {/* Blurred artwork layer - optimized with reduced blur and will-change */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? {}
                  : {
                      scale: [1.1, 1.12, 1.1], // Reduced scale range
                    }
              }
              transition={{
                duration: 30, // Slower animation
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute inset-0"
              style={{
                backgroundImage: `url(${artworkUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                filter: "blur(40px) brightness(0.4)", // Reduced blur from 80px to 40px
                transform: "scale(1.2)", // Reduced scale from 1.3 to 1.2
                willChange: "transform", // GPU hint
              }}
              role="presentation"
              aria-hidden="true"
            />

            {/* Overlay gradient for depth */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 50% 50%, transparent 0%, rgba(0,0,0,0.7) 100%)",
              }}
              role="presentation"
              aria-hidden="true"
            />

            {/* Animated light spots - reduced to single spot and optimized */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? { opacity: 0.4 }
                  : {
                      opacity: [0.3, 0.4, 0.3], // Only animate opacity, not position
                    }
              }
              transition={{
                duration: 8, // Faster, simpler animation
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute left-1/4 top-1/4 h-96 w-96 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(var(--theme-primary-rgb), 0.25) 0%, transparent 70%)",
                filter: "blur(40px)", // Reduced blur from 60px
                willChange: "opacity", // GPU hint
              }}
              role="presentation"
              aria-hidden="true"
            />
          </motion.div>
        ) : (
          // Generic animated background with theme colors
          <motion.div
            key="generic"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
            className="absolute inset-0"
          >
            {/* Animated gradient base */}
            <div
              className="absolute inset-0 transition-all duration-100 ease-linear"
              style={{
                background: prefersReducedMotion
                  ? `linear-gradient(45deg, 
                      rgba(var(--theme-primary-rgb), 0.15) 0%, 
                      rgba(var(--theme-secondary-rgb), 0.1) 50%, 
                      rgba(var(--theme-primary-rgb), 0.05) 100%)`
                  : `linear-gradient(${gradientPosition}deg, 
                      rgba(var(--theme-primary-rgb), 0.15) 0%, 
                      rgba(var(--theme-secondary-rgb), 0.1) 50%, 
                      rgba(var(--theme-primary-rgb), 0.05) 100%)`,
              }}
              role="presentation"
              aria-hidden="true"
            />

            {/* Floating orbs - reduced to single orb and optimized */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? {}
                  : {
                      scale: [1, 1.1, 1], // Only animate scale, not position
                      opacity: [0.8, 1, 0.8],
                    }
              }
              transition={{
                duration: 20, // Slower animation
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(var(--theme-primary-rgb), 0.2) 0%, transparent 70%)",
                filter: "blur(50px)", // Reduced blur from 80px
                willChange: "transform, opacity", // GPU hint
              }}
              role="presentation"
              aria-hidden="true"
            />

            {/* Mesh gradient overlay */}
            <div
              className="absolute inset-0 opacity-30"
              style={{
                background: `radial-gradient(ellipse at 30% 50%, 
                  rgba(var(--theme-primary-rgb), 0.2) 0%, 
                  transparent 50%),
                  radial-gradient(ellipse at 70% 50%, 
                  rgba(var(--theme-secondary-rgb), 0.15) 0%, 
                  transparent 50%)`,
              }}
              role="presentation"
              aria-hidden="true"
            />

            {/* Static noise texture - removed animation for performance */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                opacity: 0.02, // Static opacity
              }}
              role="presentation"
              aria-hidden="true"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dark overlay to ensure content readability */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: "radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.4) 100%)",
        }}
        role="presentation"
        aria-hidden="true"
      />
    </div>
  );
}
