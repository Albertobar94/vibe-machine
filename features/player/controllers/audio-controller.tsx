"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { logger } from "@/lib/logger";
import type { TrackMetadata } from "@/lib/types";

import type { AudioContextValue } from "./types";

const AudioContext = createContext<AudioContextValue | undefined>(undefined);

interface AudioControllerProps {
  children: React.ReactNode;
}

export function AudioController({ children }: AudioControllerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);

  // Audio state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Artwork state
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);
  const [artworkLoading, setArtworkLoading] = useState(false);

  // Track ID for asset:// URLs
  const [trackId, setTrackId] = useState<string | null>(null);

  // RAF loop for smooth time updates
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let frameId: number | null = null;
    let isRunning = true;
    let lastUpdate = 0;
    const updateInterval = 100; // Update every 100ms

    const tick = (timestamp: number) => {
      if (!isRunning) return;

      if (timestamp - lastUpdate >= updateInterval) {
        lastUpdate = timestamp;
        if (!audio.paused) {
          setCurrentTime(audio.currentTime);
        }
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      isRunning = false;
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, []);

  // Audio event listeners
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
      setIsLoaded(true);
    };

    const handleCanPlay = () => {
      setIsLoaded(true);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => setIsPlaying(false);

    const handleDurationChange = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleError = (e: Event) => {
      logger.error("audio", "Audio error", { error: e });
    };

    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("canplay", handleCanPlay);
    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("durationchange", handleDurationChange);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("canplay", handleCanPlay);
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("durationchange", handleDurationChange);
      audio.removeEventListener("error", handleError);
    };
  }, []);

  const play = useCallback(async () => {
    if (audioRef.current) {
      await audioRef.current.play();
    }
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const togglePlayPause = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play().catch((err) => logger.error("audio", "Failed to play", { error: err }));
    }
  }, [isPlaying, play, pause]);

  const seek = useCallback(
    (time: number) => {
      const audio = audioRef.current;
      if (!audio || !isLoaded) return;

      const seekTime = Math.max(0, Math.min(time, duration));
      audio.currentTime = seekTime;
      setCurrentTime(seekTime);

      if (!isPlaying) {
        audio.play().catch((err) => logger.error("audio", "Failed to play", { error: err }));
      }
    },
    [isLoaded, duration, isPlaying]
  );

  // Load track assets using asset:// protocol (data already cached by Rust)
  const loadTrackAssets = useCallback(async (newTrackId: string, metadata: TrackMetadata) => {
    // #region agent log
    const perfTimer = logger.startTimer("audio", "loadTrackAssets");
    const loadStart = performance.now();
    // #endregion

    setArtworkUrl(null);
    setArtworkLoading(true);
    setIsLoaded(false);
    setCurrentTime(0);
    setDuration(metadata.duration || 0);
    setTrackId(newTrackId);

    // Set artwork URL using asset:// protocol (memory-served, <5ms)
    if (metadata.hasArtwork) {
      setArtworkUrl(`asset://artwork/${newTrackId}`);
    }

    // Set audio source using asset:// protocol (memory-served, <10ms)
    if (audioRef.current) {
      audioRef.current.src = `asset://audio/${newTrackId}`;
      audioRef.current.load();
    }

    setArtworkLoading(false);

    // #region agent log
    const elapsed = performance.now() - loadStart;
    perfTimer.end({
      track_id: newTrackId.substring(0, 8),
      has_artwork: metadata.hasArtwork,
      duration: metadata.duration,
    });
    logger.perf("audio", "Assets loaded", elapsed, {
      track_id: newTrackId.substring(0, 8),
      exceeds_16ms: elapsed > 16,
    });
    // #endregion
  }, []);

  const reset = useCallback(() => {
    setIsPlaying(false);
    setIsLoaded(false);
    setCurrentTime(0);
    setDuration(0);
    setArtworkUrl(null);
    setArtworkLoading(false);
    setTrackId(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
  }, []);

  // Clear artwork (used after removing artwork from file)
  const clearArtwork = useCallback(() => {
    setArtworkUrl(null);
  }, []);

  const value: AudioContextValue = {
    // State
    isPlaying,
    isLoaded,
    currentTime,
    duration,
    artworkUrl,
    artworkLoading,
    trackId,
    // Actions
    play,
    pause,
    togglePlayPause,
    seek,
    loadTrackAssets,
    reset,
    clearArtwork,
    // Ref
    audioRef,
  };

  return (
    <AudioContext.Provider value={value}>
      <audio
        ref={audioRef}
        preload="auto"
        className="hidden"
        aria-label="primary-audio"
        data-audio-element="primary"
      />
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error("useAudio must be used within AudioController");
  }
  return context;
}
