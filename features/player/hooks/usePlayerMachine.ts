import { useMachine } from "@xstate/react";
import { useCallback, useRef, useEffect } from "react";
import { playerMachine } from "../machines/playerMachine";
import { getTrackMetadata, getArtwork } from "../api/tauri";
import { perfStart, perfEnd } from "@/lib/performance";
import { getCachedArtwork, getCachedMetadata } from "@/lib/cache";
import type { Decision } from "../types";

interface UsePlayerMachineOptions {
  onDecision?: (decision: Decision) => void;
  onQuit?: () => void;
}

export function usePlayerMachine(options: UsePlayerMachineOptions = {}) {
  const [state, send] = useMachine(playerMachine);
  const audioRef = useRef<HTMLAudioElement | null>(null);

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
  const isDecided = state.matches("decided");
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
          error:
            error instanceof Error ? error.message : "Failed to load track",
        });
      }
    },
    [send]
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
        audioRef.current.currentTime = Math.max(
          audioRef.current.currentTime - 5,
          0
        );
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

  // Track decisions
  const like = useCallback(() => {
    send({ type: "LIKE" });
    options.onDecision?.("like");
  }, [send, options]);

  const dislike = useCallback(() => {
    send({ type: "DISLIKE" });
    options.onDecision?.("dislike");
  }, [send, options]);

  const skip = useCallback(() => {
    send({ type: "SKIP" });
    options.onDecision?.("skip");
  }, [send, options]);

  const edit = useCallback(() => {
    send({ type: "EDIT" });
    options.onDecision?.("edit");
  }, [send, options]);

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
      } else if (
        (isSmartPlayPaused || isSmartPlayComplete) &&
        !audioRef.current.paused
      ) {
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
    isDecided,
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

    // Audio ref
    audioRef,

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
