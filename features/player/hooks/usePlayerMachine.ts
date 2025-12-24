import { useMachine } from "@xstate/react";
import { useCallback, useEffect, useRef } from "react";

import { getCachedArtwork, getCachedMetadata } from "@/lib/cache";
import { perfEnd, perfStart } from "@/lib/performance";

import { getArtwork, getTrackMetadata } from "../api/tauri";
import { playerMachine } from "../machines/playerMachine";
import type { Decision } from "../types";
import { base64ToBlob, crossfade, detectMimeType } from "../utils/crossfade";

interface UsePlayerMachineOptions {
  initialTracks?: string[];
  onDecision?: (decision: Decision) => void;
  onQuit?: () => void;
}

export function usePlayerMachine(options: UsePlayerMachineOptions = {}) {
  const { initialTracks = [] } = options;
  const [state, send] = useMachine(playerMachine, {
    input: { tracks: initialTracks },
  });

  // Dual audio refs for A/B crossfade pattern
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioRefB = useRef<HTMLAudioElement | null>(null);

  // Derived state helpers
  const isIdle = state.matches("idle");
  const isLoadingTrack = state.matches("loadingTrack");
  const isReviewing = state.matches("reviewing");
  const isSmartPlayActive = state.matches({ reviewing: "smartPlayActive" });
  const isSmartPlayPlaying = state.matches({
    reviewing: { smartPlayActive: "playingSection" },
  });
  const isSmartPlayPaused = state.matches({
    reviewing: { smartPlayActive: "paused" },
  });
  const isSmartPlayComplete = state.matches({
    reviewing: { smartPlayActive: "allSectionsComplete" },
  });
  const isNormalMode = state.matches({ reviewing: "normalMode" });
  const isNormalPlaying = state.matches({
    reviewing: { normalMode: "playing" },
  });
  const isErrorLoading = state.matches("errorLoading");
  const isDone = state.matches("done");

  // Load a track with caching for better performance
  const loadTrack = useCallback(
    async (trackPath: string) => {
      perfStart("track-switch");
      send({ type: "LOAD_TRACK", trackPath });

      try {
        // Use cached metadata if available
        const metadata = await getCachedMetadata(trackPath, getTrackMetadata);
        let artwork: string | null = null;

        if (metadata.hasArtwork) {
          // Use cached artwork if available
          artwork = await getCachedArtwork(trackPath, getArtwork);
        }

        send({ type: "TRACK_LOADED", metadata, artwork });
        perfEnd("track-switch");
      } catch (error) {
        perfEnd("track-switch");
        send({
          type: "LOAD_ERROR",
          error: error instanceof Error ? error.message : "Failed to load track",
        });
      }
    },
    [send]
  );

  // Prefetch next track for instant switching (runs in background)
  const prefetchNextTrack = useCallback(
    async (trackPath: string) => {
      perfStart("prefetch");

      try {
        // Fetch metadata (cached)
        const metadata = await getCachedMetadata(trackPath, getTrackMetadata);

        // Fetch artwork and convert to Blob URL (cached)
        let artworkUrl: string | null = null;
        if (metadata.hasArtwork) {
          const artworkBase64 = await getCachedArtwork(trackPath, getArtwork);
          if (artworkBase64) {
            const mimeType = detectMimeType(artworkBase64);
            const blob = base64ToBlob(artworkBase64, mimeType);
            artworkUrl = URL.createObjectURL(blob);
          }
        }

        // Calculate Smart Play first timestamp if enabled
        const smartPlayEnabled = state.context.smartPlay.settings.enabled;
        const firstTimestamp = smartPlayEnabled
          ? state.context.smartPlay.activePreset.timestamps[0]
          : null;

        // Send prefetch complete event
        send({
          type: "PREFETCH_COMPLETE",
          metadata,
          artworkUrl,
          firstTimestamp,
        });

        // Determine which audio element to preload into
        const targetElement =
          state.context.activeAudioElement === "A" ? audioRefB.current : audioRef.current;

        if (targetElement) {
          // Load audio into hidden element
          targetElement.src = `asset://localhost/${encodeURIComponent(trackPath)}`;
          targetElement.load();

          // Pre-seek to Smart Play position if enabled
          if (firstTimestamp !== null) {
            const handleCanPlay = () => {
              if (targetElement) {
                targetElement.currentTime = firstTimestamp;
                send({ type: "AUDIO_PRELOAD_READY" });
              }
              targetElement?.removeEventListener("canplay", handleCanPlay);
            };
            targetElement.addEventListener("canplay", handleCanPlay, { once: true });
          } else {
            // No Smart Play, just wait for canplay
            targetElement.addEventListener("canplay", () => send({ type: "AUDIO_PRELOAD_READY" }), {
              once: true,
            });
          }
        }

        perfEnd("prefetch");
      } catch (error) {
        perfEnd("prefetch");
        console.error("[Prefetch] Failed to prefetch track:", error);
        // Non-fatal - just clear prefetch state
        send({ type: "CLEAR_PREFETCH" });
      }
    },
    [send, state.context.smartPlay, state.context.activeAudioElement]
  );

  // Playback controls
  const play = useCallback(() => {
    send({ type: "PLAY" });
    audioRef.current?.play();
  }, [send]);

  const pause = useCallback(() => {
    send({ type: "PAUSE" });
    audioRef.current?.pause();
  }, [send]);

  const seek = useCallback(
    (time: number) => {
      send({ type: "SEEK", time });
      if (audioRef.current) {
        audioRef.current.currentTime = time;
      }
    },
    [send]
  );

  const seekForward = useCallback(() => {
    if (isSmartPlayActive) {
      send({ type: "SMART_PLAY_NEXT" });
    } else {
      send({ type: "SEEK_FORWARD" });
      if (audioRef.current) {
        audioRef.current.currentTime = Math.min(
          audioRef.current.currentTime + 5,
          audioRef.current.duration
        );
      }
    }
  }, [send, isSmartPlayActive]);

  const seekBackward = useCallback(() => {
    if (isSmartPlayActive) {
      send({ type: "SMART_PLAY_PREV" });
    } else {
      send({ type: "SEEK_BACKWARD" });
      if (audioRef.current) {
        audioRef.current.currentTime = Math.max(audioRef.current.currentTime - 5, 0);
      }
    }
  }, [send, isSmartPlayActive]);

  // Smart Play controls
  const startSmartPlay = useCallback(() => {
    send({ type: "SMART_PLAY_START" });
  }, [send]);

  const stopSmartPlay = useCallback(() => {
    send({ type: "SMART_PLAY_STOP" });
  }, [send]);

  const smartPlayNext = useCallback(() => {
    send({ type: "SMART_PLAY_NEXT" });
  }, [send]);

  const smartPlayPrev = useCallback(() => {
    send({ type: "SMART_PLAY_PREV" });
  }, [send]);

  const smartPlayReplay = useCallback(() => {
    send({ type: "SMART_PLAY_REPLAY" });
  }, [send]);

  // Track decisions with instant swap + crossfade support
  const like = useCallback(() => {
    // If fast path is ready, trigger crossfade
    if (state.context.preloadedAudioReady) {
      const fromElement =
        state.context.activeAudioElement === "A" ? audioRef.current : audioRefB.current;
      const toElement =
        state.context.activeAudioElement === "A" ? audioRefB.current : audioRef.current;
      crossfade(fromElement, toElement, 100);
    }

    // Revoke old Blob URL
    if (state.context.artwork?.startsWith("blob:")) {
      setTimeout(() => URL.revokeObjectURL(state.context.artwork!), 0);
    }

    send({ type: "LIKE" });
    // Defer file operation
    setTimeout(() => options.onDecision?.("like"), 0);
  }, [
    send,
    options,
    state.context.preloadedAudioReady,
    state.context.activeAudioElement,
    state.context.artwork,
  ]);

  const dislike = useCallback(() => {
    // If fast path is ready, trigger crossfade
    if (state.context.preloadedAudioReady) {
      const fromElement =
        state.context.activeAudioElement === "A" ? audioRef.current : audioRefB.current;
      const toElement =
        state.context.activeAudioElement === "A" ? audioRefB.current : audioRef.current;
      crossfade(fromElement, toElement, 100);
    }

    // Revoke old Blob URL
    if (state.context.artwork?.startsWith("blob:")) {
      setTimeout(() => URL.revokeObjectURL(state.context.artwork!), 0);
    }

    send({ type: "DISLIKE" });
    // Defer file operation
    setTimeout(() => options.onDecision?.("dislike"), 0);
  }, [
    send,
    options,
    state.context.preloadedAudioReady,
    state.context.activeAudioElement,
    state.context.artwork,
  ]);

  const skip = useCallback(() => {
    // If fast path is ready, trigger crossfade
    if (state.context.preloadedAudioReady) {
      const fromElement =
        state.context.activeAudioElement === "A" ? audioRef.current : audioRefB.current;
      const toElement =
        state.context.activeAudioElement === "A" ? audioRefB.current : audioRef.current;
      crossfade(fromElement, toElement, 100);
    }

    // Revoke old Blob URL
    if (state.context.artwork?.startsWith("blob:")) {
      setTimeout(() => URL.revokeObjectURL(state.context.artwork!), 0);
    }

    send({ type: "SKIP" });
    // Defer file operation
    setTimeout(() => options.onDecision?.("skip"), 0);
  }, [
    send,
    options,
    state.context.preloadedAudioReady,
    state.context.activeAudioElement,
    state.context.artwork,
  ]);

  const edit = useCallback(() => {
    // If fast path is ready, trigger crossfade
    if (state.context.preloadedAudioReady) {
      const fromElement =
        state.context.activeAudioElement === "A" ? audioRef.current : audioRefB.current;
      const toElement =
        state.context.activeAudioElement === "A" ? audioRefB.current : audioRef.current;
      crossfade(fromElement, toElement, 100);
    }

    // Revoke old Blob URL
    if (state.context.artwork?.startsWith("blob:")) {
      setTimeout(() => URL.revokeObjectURL(state.context.artwork!), 0);
    }

    send({ type: "EDIT" });
    // Defer file operation
    setTimeout(() => options.onDecision?.("edit"), 0);
  }, [
    send,
    options,
    state.context.preloadedAudioReady,
    state.context.activeAudioElement,
    state.context.artwork,
  ]);

  const quit = useCallback(() => {
    send({ type: "QUIT" });
    options.onQuit?.();
  }, [send, options]);

  // Preset management
  const selectPreset = useCallback(
    (presetId: string) => {
      send({ type: "PRESET_SELECT", presetId });
    },
    [send]
  );

  // Time update handler (call from audio element's timeupdate event)
  const handleTimeUpdate = useCallback(
    (time: number) => {
      send({ type: "TIME_UPDATE", time });

      // Check if Smart Play section is complete
      if (isSmartPlayPlaying) {
        const { activePreset, sectionStartTime } = state.context.smartPlay;
        const elapsed = time - sectionStartTime;

        if (elapsed >= activePreset.duration) {
          send({ type: "SECTION_COMPLETE" });
        }
      }
    },
    [send, isSmartPlayPlaying, state.context.smartPlay]
  );

  // Sync audio element with Smart Play state
  useEffect(() => {
    if (!audioRef.current) return;

    if (isSmartPlayActive) {
      const targetTime = state.context.smartPlay.sectionStartTime;
      if (Math.abs(audioRef.current.currentTime - targetTime) > 0.5) {
        audioRef.current.currentTime = targetTime;
      }

      if (isSmartPlayPlaying && audioRef.current.paused) {
        audioRef.current.play();
      } else if ((isSmartPlayPaused || isSmartPlayComplete) && !audioRef.current.paused) {
        audioRef.current.pause();
      }
    }
  }, [
    isSmartPlayActive,
    isSmartPlayPlaying,
    isSmartPlayPaused,
    isSmartPlayComplete,
    state.context.smartPlay.sectionStartTime,
  ]);

  // Trigger prefetch when entering reviewing state (background operation)
  useEffect(() => {
    if (
      isReviewing &&
      state.context.currentIndex + 1 < state.context.tracks.length &&
      !state.context.prefetchedMetadata
    ) {
      const nextTrackPath = state.context.tracks[state.context.currentIndex + 1];
      // Defer to next tick to avoid blocking the main thread
      setTimeout(() => prefetchNextTrack(nextTrackPath), 0);
    }
  }, [
    isReviewing,
    state.context.currentIndex,
    state.context.tracks,
    state.context.prefetchedMetadata,
    prefetchNextTrack,
  ]);

  // Blob URL cleanup on unmount
  useEffect(() => {
    return () => {
      if (state.context.artwork?.startsWith("blob:")) {
        URL.revokeObjectURL(state.context.artwork);
      }
      if (state.context.prefetchedArtwork?.startsWith("blob:")) {
        URL.revokeObjectURL(state.context.prefetchedArtwork);
      }
    };
  }, [state.context.artwork, state.context.prefetchedArtwork]);

  return {
    // State
    state,

    // Derived state
    isIdle,
    isLoadingTrack,
    isReviewing,
    isSmartPlayActive,
    isSmartPlayPlaying,
    isSmartPlayPaused,
    isSmartPlayComplete,
    isNormalMode,
    isNormalPlaying,
    isErrorLoading,
    isDone,
    isPlaying: state.context.isPlaying,

    // Context
    currentMetadata: state.context.currentMetadata,
    artwork: state.context.artwork,
    currentTime: state.context.currentTime,
    duration: state.context.duration,
    decision: state.context.decision,
    error: state.context.error,
    smartPlay: state.context.smartPlay,

    // Audio refs (dual A/B pattern for crossfade)
    audioRef,
    audioRefB,

    // Actions
    loadTrack,
    play,
    pause,
    seek,
    seekForward,
    seekBackward,
    startSmartPlay,
    stopSmartPlay,
    smartPlayNext,
    smartPlayPrev,
    smartPlayReplay,
    like,
    dislike,
    skip,
    edit,
    quit,
    selectPreset,
    handleTimeUpdate,
  };
}
