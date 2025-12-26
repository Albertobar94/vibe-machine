"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { logger } from "@/lib/logger";
import { useApp } from "@/lib/store";

import { useAudio } from "./audio-controller";
import type { SmartPlayContextValue } from "./types";

const SmartPlayContext = createContext<SmartPlayContextValue | undefined>(undefined);

interface SmartPlayControllerProps {
  children: React.ReactNode;
}

export function SmartPlayController({ children }: SmartPlayControllerProps) {
  const { profile } = useApp();
  const settings = profile.smartPlay;
  const { audioRef, isLoaded } = useAudio();

  // Smart Play state
  const [active, setActive] = useState(false);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);

  // Refs for RAF loop
  const smartPlayRef = useRef({
    active: false,
    index: 0,
    startTime: 0,
    isSeeking: false,
  });
  const animationFrameRef = useRef<number | null>(null);
  const settingsRef = useRef(settings);

  // Keep settings ref up to date
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // Reset Smart Play when track changes (isLoaded becomes false then true)
  // This is an intentional state reset when the dependency changes - not a cascading render issue
  useEffect(() => {
    if (!isLoaded) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional reset when track unloads
      setActive(false);
      setCurrentSectionIndex(0);
      setIsSeeking(false);
      smartPlayRef.current = {
        active: false,
        index: 0,
        startTime: 0,
        isSeeking: false,
      };
    }
  }, [isLoaded]);

  // Auto-start Smart Play when track is loaded and settings are enabled
  // Listen for canplay event directly - don't depend on isLoaded state to avoid race condition
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleCanPlay = () => {
      const currentSettings = settingsRef.current;
      logger.debug("smartplay", "canplay fired", {
        enabled: currentSettings.enabled,
        timestamps: currentSettings.timestamps.length,
        duration: currentSettings.duration,
      });

      if (currentSettings.enabled && currentSettings.timestamps.length > 0) {
        const firstTimestamp = currentSettings.timestamps[0];
        logger.info("smartplay", "Starting at timestamp", { firstTimestamp });

        smartPlayRef.current = {
          active: true,
          index: 0,
          startTime: firstTimestamp,
          isSeeking: true,
        };
        setActive(true);
        setCurrentSectionIndex(0);
        setIsSeeking(true);

        const handleSeeked = () => {
          logger.debug("smartplay", "Seeked to first section");
          smartPlayRef.current.isSeeking = false;
          setIsSeeking(false);
          audio.removeEventListener("seeked", handleSeeked);
        };
        audio.addEventListener("seeked", handleSeeked);
        audio.currentTime = firstTimestamp;
        audio.play().catch((err) => logger.error("smartplay", "Failed to play", { error: err }));
      }
    };

    audio.addEventListener("canplay", handleCanPlay);
    return () => audio.removeEventListener("canplay", handleCanPlay);
  }, [audioRef]);

  // RAF loop for Smart Play timing
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let lastUpdate = 0;
    const updateInterval = 100;
    let isRunning = true;
    let localFrameId: number | null = null;

    const tick = (timestamp: number) => {
      if (!isRunning) return;

      const sp = smartPlayRef.current;
      const isAudioPlaying = !audio.paused;
      const isSmartPlayActive = sp.active && !sp.isSeeking;

      if (!isAudioPlaying && !isSmartPlayActive) {
        localFrameId = requestAnimationFrame(tick);
        animationFrameRef.current = localFrameId;
        return;
      }

      if (timestamp - lastUpdate >= updateInterval) {
        lastUpdate = timestamp;
        const currentSettings = settingsRef.current;

        if (sp.active && !sp.isSeeking && isAudioPlaying && currentSettings.timestamps.length > 0) {
          const elapsed = audio.currentTime - sp.startTime;

          if (elapsed >= currentSettings.duration) {
            if (sp.index < currentSettings.timestamps.length - 1) {
              // Move to next section
              const nextIdx = sp.index + 1;
              const nextTime = currentSettings.timestamps[nextIdx];
              sp.isSeeking = true;
              sp.index = nextIdx;
              sp.startTime = nextTime;
              setCurrentSectionIndex(nextIdx);
              setIsSeeking(true);

              const handleSeeked = () => {
                sp.isSeeking = false;
                setIsSeeking(false);
                audio.removeEventListener("seeked", handleSeeked);
              };
              audio.addEventListener("seeked", handleSeeked);
              audio.currentTime = nextTime;
            } else {
              // All sections complete - reset and pause
              sp.index = 0;
              sp.startTime = currentSettings.timestamps[0];
              sp.isSeeking = false;
              setCurrentSectionIndex(0);
              setIsSeeking(false);
              audio.pause();
            }
          }
        }
      }

      localFrameId = requestAnimationFrame(tick);
      animationFrameRef.current = localFrameId;
    };

    localFrameId = requestAnimationFrame(tick);
    animationFrameRef.current = localFrameId;

    return () => {
      isRunning = false;
      if (localFrameId !== null) {
        cancelAnimationFrame(localFrameId);
      }
      animationFrameRef.current = null;
    };
  }, [audioRef]);

  const start = useCallback(() => {
    const audio = audioRef.current;
    const currentSettings = settingsRef.current;
    if (!audio || currentSettings.timestamps.length === 0) return;

    const firstTimestamp = currentSettings.timestamps[0];
    smartPlayRef.current = {
      active: true,
      index: 0,
      startTime: firstTimestamp,
      isSeeking: true,
    };
    setActive(true);
    setCurrentSectionIndex(0);
    setIsSeeking(true);

    const handleSeeked = () => {
      smartPlayRef.current.isSeeking = false;
      setIsSeeking(false);
      audio.removeEventListener("seeked", handleSeeked);
    };
    audio.addEventListener("seeked", handleSeeked);
    audio.currentTime = firstTimestamp;
    audio.play().catch((err) => logger.error("smartplay", "Failed to play", { error: err }));
  }, [audioRef]);

  const stop = useCallback(() => {
    smartPlayRef.current.active = false;
    smartPlayRef.current.isSeeking = false;
    setActive(false);
    setCurrentSectionIndex(0);
    setIsSeeking(false);
    audioRef.current?.pause();
  }, [audioRef]);

  const toggle = useCallback(() => {
    if (active) {
      stop();
    } else {
      start();
    }
  }, [active, start, stop]);

  const nextSection = useCallback(() => {
    const audio = audioRef.current;
    const currentSettings = settingsRef.current;
    const sp = smartPlayRef.current;
    if (!audio || !sp.active || currentSettings.timestamps.length === 0) return;

    if (sp.index < currentSettings.timestamps.length - 1) {
      const nextIdx = sp.index + 1;
      const nextTime = currentSettings.timestamps[nextIdx];
      sp.isSeeking = true;
      sp.index = nextIdx;
      sp.startTime = nextTime;
      setCurrentSectionIndex(nextIdx);
      setIsSeeking(true);

      const handleSeeked = () => {
        sp.isSeeking = false;
        setIsSeeking(false);
        audio.removeEventListener("seeked", handleSeeked);
      };
      audio.addEventListener("seeked", handleSeeked);
      audio.currentTime = nextTime;

      if (audio.paused) {
        audio.play().catch((err) => logger.error("smartplay", "Failed to play", { error: err }));
      }
    }
  }, [audioRef]);

  const previousSection = useCallback(() => {
    const audio = audioRef.current;
    const currentSettings = settingsRef.current;
    const sp = smartPlayRef.current;
    if (!audio || !sp.active || currentSettings.timestamps.length === 0) return;

    if (sp.index > 0) {
      const prevIdx = sp.index - 1;
      const prevTime = currentSettings.timestamps[prevIdx];
      sp.isSeeking = true;
      sp.index = prevIdx;
      sp.startTime = prevTime;
      setCurrentSectionIndex(prevIdx);
      setIsSeeking(true);

      const handleSeeked = () => {
        sp.isSeeking = false;
        setIsSeeking(false);
        audio.removeEventListener("seeked", handleSeeked);
      };
      audio.addEventListener("seeked", handleSeeked);
      audio.currentTime = prevTime;

      if (audio.paused) {
        audio.play().catch((err) => logger.error("smartplay", "Failed to play", { error: err }));
      }
    }
  }, [audioRef]);

  const replay = useCallback(() => {
    if (active) {
      start();
    }
  }, [active, start]);

  const value: SmartPlayContextValue = {
    // State
    active,
    currentSectionIndex,
    totalSections: settings.timestamps.length,
    isSeeking,
    // Settings
    settings,
    // Actions
    start,
    stop,
    toggle,
    nextSection,
    previousSection,
    replay,
  };

  return <SmartPlayContext.Provider value={value}>{children}</SmartPlayContext.Provider>;
}

export function useSmartPlay() {
  const context = useContext(SmartPlayContext);
  if (!context) {
    throw new Error("useSmartPlay must be used within SmartPlayController");
  }
  return context;
}
