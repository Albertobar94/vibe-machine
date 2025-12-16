"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";

interface AnimatedBackgroundProps {
  artworkUrl?: string | null;
}

export function AnimatedBackground({ artworkUrl }: AnimatedBackgroundProps) {
  const [gradientPosition, setGradientPosition] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Check for reduced motion preference (accessibility)
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Animate gradient position for generic background
  useEffect(() => {
    if (prefersReducedMotion) return;

    const interval = setInterval(() => {
      setGradientPosition((prev) => (prev + 2) % 360);
    }, 50);
    return () => clearInterval(interval);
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
            {/* Blurred artwork layer */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? {}
                  : {
                      scale: [1.1, 1.15, 1.1],
                      x: [-30, 30, -30],
                      y: [-30, 30, -30],
                    }
              }
              transition={{
                duration: 20,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute inset-0"
              style={{
                backgroundImage: `url(${artworkUrl})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                filter: "blur(80px) brightness(0.4)",
                transform: "scale(1.3)",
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

            {/* Animated light spots */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? { opacity: 0.4 }
                  : {
                      x: [0, 120, 0],
                      y: [0, -120, 0],
                      opacity: [0.3, 0.5, 0.3],
                    }
              }
              transition={{
                duration: 10,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(var(--theme-primary-rgb), 0.3) 0%, transparent 70%)",
                filter: "blur(60px)",
              }}
              role="presentation"
              aria-hidden="true"
            />
            <motion.div
              animate={
                prefersReducedMotion
                  ? { opacity: 0.4 }
                  : {
                      x: [0, -120, 0],
                      y: [0, 120, 0],
                      opacity: [0.3, 0.5, 0.3],
                    }
              }
              transition={{
                duration: 12,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.5,
              }}
              className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(var(--theme-secondary-rgb), 0.3) 0%, transparent 70%)",
                filter: "blur(60px)",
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

            {/* Floating orbs */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? {}
                  : {
                      x: [0, 220, 0],
                      y: [0, -180, 0],
                      scale: [1, 1.2, 1],
                    }
              }
              transition={{
                duration: 16,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute top-20 left-20 w-[500px] h-[500px] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(var(--theme-primary-rgb), 0.25) 0%, transparent 70%)",
                filter: "blur(80px)",
              }}
              role="presentation"
              aria-hidden="true"
            />

            <motion.div
              animate={
                prefersReducedMotion
                  ? {}
                  : {
                      x: [0, -180, 0],
                      y: [0, 220, 0],
                      scale: [1, 1.3, 1],
                    }
              }
              transition={{
                duration: 18,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 1,
              }}
              className="absolute top-1/2 right-20 w-[600px] h-[600px] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(var(--theme-secondary-rgb), 0.2) 0%, transparent 70%)",
                filter: "blur(80px)",
              }}
              role="presentation"
              aria-hidden="true"
            />

            <motion.div
              animate={
                prefersReducedMotion
                  ? {}
                  : {
                      x: [0, 140, 0],
                      y: [0, -140, 0],
                      scale: [1, 1.15, 1],
                    }
              }
              transition={{
                duration: 14,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 2,
              }}
              className="absolute bottom-20 left-1/3 w-[400px] h-[400px] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(var(--theme-success-rgb), 0.15) 0%, transparent 70%)",
                filter: "blur(80px)",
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

            {/* Animated noise texture */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? { opacity: 0.03 }
                  : {
                      opacity: [0.02, 0.04, 0.02],
                    }
              }
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="absolute inset-0"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                opacity: 0.03,
              }}
              role="presentation"
              aria-hidden="true"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dark overlay to ensure content readability */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse at center, transparent 0%, rgba(0,0,0,0.4) 100%)",
        }}
        role="presentation"
        aria-hidden="true"
      />
    </div>
  );
}
