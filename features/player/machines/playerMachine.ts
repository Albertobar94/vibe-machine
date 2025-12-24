import { assign, setup } from "xstate";

import type { Decision, SmartPlayPreset, SmartPlaySettings, TrackMetadata } from "../types";
import { BUILT_IN_PRESETS, DEFAULT_SMART_PLAY_SETTINGS } from "../types";

// Context
export interface PlayerContext {
  // Track data
  tracks: string[];
  currentIndex: number;
  currentMetadata: TrackMetadata | null;
  artwork: string | null;

  // Prefetch system (READY BEFORE keydown)
  prefetchedMetadata: TrackMetadata | null;
  prefetchedArtwork: string | null; // Blob URL
  preloadedAudioReady: boolean;
  prefetchedFirstTimestamp: number | null; // Smart Play pre-calculated start position
  activeAudioElement: "A" | "B"; // Dual audio element tracking

  // Playback state
  isPlaying: boolean;
  currentTime: number;
  duration: number;

  // Decision
  decision: Decision | null;

  // Smart Play
  smartPlay: {
    settings: SmartPlaySettings;
    activePreset: SmartPlayPreset;
    currentSectionIndex: number;
    sectionStartTime: number;
  };

  // Session statistics (moved from appMachine)
  sessionStats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
    edited: number;
  };

  // Error
  error: string | null;
}

// Events
export type PlayerEvent =
  // Track loading
  | { type: "LOAD_TRACK"; trackPath: string }
  | { type: "TRACK_LOADED"; metadata: TrackMetadata; artwork: string | null }
  | { type: "LOAD_ERROR"; error: string }
  | { type: "RETRY" } // Retry loading after error
  // Playback control
  | { type: "PLAY" }
  | { type: "PAUSE" }
  | { type: "SEEK"; time: number }
  | { type: "SEEK_FORWARD" } // +5s in normal mode
  | { type: "SEEK_BACKWARD" } // -5s in normal mode
  | { type: "TIME_UPDATE"; time: number }
  | { type: "TRACK_ENDED" }
  // Track decisions
  | { type: "LIKE" }
  | { type: "DISLIKE" }
  | { type: "SKIP" }
  | { type: "EDIT" }
  | { type: "QUIT" }
  // Prefetch system (background loading of next track)
  | { type: "PREFETCH_START" }
  | {
      type: "PREFETCH_COMPLETE";
      metadata: TrackMetadata;
      artworkUrl: string | null; // Blob URL
      firstTimestamp: number | null; // Smart Play pre-calculated start position
    }
  | { type: "AUDIO_PRELOAD_READY" } // Hidden audio element buffered and ready
  | { type: "USE_PREFETCHED" } // Instant swap (prefetched → current)
  | { type: "CLEAR_PREFETCH" } // Clear prefetch state
  // Smart Play events
  | { type: "SMART_PLAY_START" }
  | { type: "SMART_PLAY_STOP" }
  | { type: "SMART_PLAY_NEXT" } // Arrow Right during Smart Play
  | { type: "SMART_PLAY_PREV" } // Arrow Left during Smart Play
  | { type: "SMART_PLAY_REPLAY" } // R key: restart from first section
  | { type: "SECTION_COMPLETE" }
  | { type: "SEEK_COMPLETE" }
  // Preset management
  | { type: "PRESET_SELECT"; presetId: string }
  | {
      type: "PRESET_CREATE";
      preset: Omit<SmartPlayPreset, "id" | "isBuiltIn">;
    }
  | {
      type: "PRESET_UPDATE";
      presetId: string;
      changes: Partial<SmartPlayPreset>;
    }
  | { type: "PRESET_DELETE"; presetId: string }
  | { type: "PRESET_DUPLICATE"; presetId: string };

const getPresetById = (presets: SmartPlayPreset[], id: string): SmartPlayPreset => {
  return presets.find((p) => p.id === id) || BUILT_IN_PRESETS[0];
};

const initialContext: PlayerContext = {
  tracks: [],
  currentIndex: 0,
  currentMetadata: null,
  artwork: null,

  // Prefetch system (initially empty)
  prefetchedMetadata: null,
  prefetchedArtwork: null,
  preloadedAudioReady: false,
  prefetchedFirstTimestamp: null,
  activeAudioElement: "A",

  isPlaying: false,
  currentTime: 0,
  duration: 0,
  decision: null,
  smartPlay: {
    settings: DEFAULT_SMART_PLAY_SETTINGS,
    activePreset: BUILT_IN_PRESETS[0],
    currentSectionIndex: 0,
    sectionStartTime: 0,
  },

  // Session stats (initially zero)
  sessionStats: {
    total: 0,
    liked: 0,
    disliked: 0,
    skipped: 0,
    edited: 0,
  },

  error: null,
};

export const playerMachine = setup({
  types: {
    context: {} as PlayerContext,
    events: {} as PlayerEvent,
    input: {} as { tracks?: string[] },
  },
  guards: {
    hasNextSection: ({ context }) => {
      const { activePreset, currentSectionIndex } = context.smartPlay;
      return currentSectionIndex < activePreset.timestamps.length - 1;
    },
    hasPrevSection: ({ context }) => {
      return context.smartPlay.currentSectionIndex > 0;
    },
    smartPlayEnabled: ({ context }) => context.smartPlay.settings.enabled,
    hasDestFolder: () => {
      // This will be checked at runtime via parent machine context
      // For now, always return true - actual logic handled in processing
      return true;
    },

    // NEW: Decision flow guards (CRITICAL - order matters!)
    isLastTrack: ({ context }) => {
      return context.currentIndex >= context.tracks.length - 1;
    },
    canUseFastPath: ({ context }) => {
      return context.prefetchedMetadata !== null && context.preloadedAudioReady;
    },
    hasMoreTracks: ({ context }) => {
      return context.currentIndex < context.tracks.length - 1;
    },
  },
  actions: {
    setTrackMetadata: assign({
      currentMetadata: ({ event }) => {
        if (event.type === "TRACK_LOADED") return event.metadata;
        return null;
      },
      artwork: ({ event }) => {
        if (event.type === "TRACK_LOADED") return event.artwork;
        return null;
      },
      duration: ({ event }) => {
        if (event.type === "TRACK_LOADED") return event.metadata.duration;
        return 0;
      },
    }),
    setLoadError: assign({
      error: ({ event }) => {
        if (event.type === "LOAD_ERROR") return event.error;
        return null;
      },
    }),
    clearError: assign({
      error: () => null,
    }),
    startPlayback: assign({
      isPlaying: () => true,
    }),
    pausePlayback: assign({
      isPlaying: () => false,
    }),
    updateTime: assign({
      currentTime: ({ event }) => {
        if (event.type === "TIME_UPDATE") return event.time;
        return 0;
      },
    }),
    seekTo: assign({
      currentTime: ({ event }) => {
        if (event.type === "SEEK") return event.time;
        return 0;
      },
    }),
    seekForward5s: assign({
      currentTime: ({ context }) => Math.min(context.currentTime + 5, context.duration),
    }),
    seekBackward5s: assign({
      currentTime: ({ context }) => Math.max(context.currentTime - 5, 0),
    }),
    initSmartPlay: assign({
      smartPlay: ({ context }) => ({
        ...context.smartPlay,
        currentSectionIndex: 0,
        sectionStartTime: context.smartPlay.activePreset.timestamps[0] || 0,
      }),
    }),
    incrementSection: assign({
      smartPlay: ({ context }) => {
        const newIndex = context.smartPlay.currentSectionIndex + 1;
        return {
          ...context.smartPlay,
          currentSectionIndex: newIndex,
          sectionStartTime: context.smartPlay.activePreset.timestamps[newIndex] || 0,
        };
      },
    }),
    decrementSection: assign({
      smartPlay: ({ context }) => {
        const newIndex = Math.max(0, context.smartPlay.currentSectionIndex - 1);
        return {
          ...context.smartPlay,
          currentSectionIndex: newIndex,
          sectionStartTime: context.smartPlay.activePreset.timestamps[newIndex] || 0,
        };
      },
    }),
    resetToFirstSection: assign({
      smartPlay: ({ context }) => ({
        ...context.smartPlay,
        currentSectionIndex: 0,
        sectionStartTime: context.smartPlay.activePreset.timestamps[0] || 0,
      }),
    }),
    seekToCurrentSection: assign({
      currentTime: ({ context }) => context.smartPlay.sectionStartTime,
    }),
    selectPreset: assign({
      smartPlay: ({ context, event }) => {
        if (event.type !== "PRESET_SELECT") return context.smartPlay;
        const preset = getPresetById(context.smartPlay.settings.presets, event.presetId);
        return {
          ...context.smartPlay,
          settings: {
            ...context.smartPlay.settings,
            activePresetId: event.presetId,
          },
          activePreset: preset,
          currentSectionIndex: 0,
          sectionStartTime: preset.timestamps[0] || 0,
        };
      },
    }),
    createPreset: assign({
      smartPlay: ({ context, event }) => {
        if (event.type !== "PRESET_CREATE") return context.smartPlay;
        const newPreset: SmartPlayPreset = {
          ...event.preset,
          id: `custom-${Date.now()}`,
          isBuiltIn: false,
        };
        return {
          ...context.smartPlay,
          settings: {
            ...context.smartPlay.settings,
            presets: [...context.smartPlay.settings.presets, newPreset],
          },
        };
      },
    }),
    updatePreset: assign({
      smartPlay: ({ context, event }) => {
        if (event.type !== "PRESET_UPDATE") return context.smartPlay;
        const updatedPresets = context.smartPlay.settings.presets.map((p) =>
          p.id === event.presetId && !p.isBuiltIn ? { ...p, ...event.changes } : p
        );
        return {
          ...context.smartPlay,
          settings: {
            ...context.smartPlay.settings,
            presets: updatedPresets,
          },
        };
      },
    }),
    deletePreset: assign({
      smartPlay: ({ context, event }) => {
        if (event.type !== "PRESET_DELETE") return context.smartPlay;
        const filteredPresets = context.smartPlay.settings.presets.filter(
          (p) => p.id !== event.presetId || p.isBuiltIn
        );
        // If active preset was deleted, switch to first preset
        const activePresetId =
          context.smartPlay.settings.activePresetId === event.presetId
            ? filteredPresets[0]?.id || "standard"
            : context.smartPlay.settings.activePresetId;
        return {
          ...context.smartPlay,
          settings: {
            ...context.smartPlay.settings,
            presets: filteredPresets,
            activePresetId,
          },
          activePreset: getPresetById(filteredPresets, activePresetId),
        };
      },
    }),
    duplicatePreset: assign({
      smartPlay: ({ context, event }) => {
        if (event.type !== "PRESET_DUPLICATE") return context.smartPlay;
        const original = context.smartPlay.settings.presets.find((p) => p.id === event.presetId);
        if (!original) return context.smartPlay;
        const duplicate: SmartPlayPreset = {
          ...original,
          id: `custom-${Date.now()}`,
          name: `${original.name} (Copy)`,
          isBuiltIn: false,
        };
        return {
          ...context.smartPlay,
          settings: {
            ...context.smartPlay.settings,
            presets: [...context.smartPlay.settings.presets, duplicate],
          },
        };
      },
    }),
    setDecision: assign({
      decision: ({ event }) => {
        switch (event.type) {
          case "LIKE":
            return "like";
          case "DISLIKE":
            return "dislike";
          case "SKIP":
            return "skip";
          case "EDIT":
            return "edit";
          case "QUIT":
            return "quit";
          default:
            return null;
        }
      },
    }),
    clearDecision: assign({
      decision: () => null,
    }),
    resetForNextTrack: assign({
      currentMetadata: () => null,
      artwork: () => null,
      currentTime: () => 0,
      duration: () => 0,
      isPlaying: () => false,
      decision: () => null,
      error: () => null,
      smartPlay: ({ context }) => ({
        ...context.smartPlay,
        currentSectionIndex: 0,
        sectionStartTime: context.smartPlay.activePreset.timestamps[0] || 0,
      }),
    }),

    // NEW: Prefetch actions
    setPrefetchedData: assign({
      prefetchedMetadata: ({ event }) => {
        if (event.type === "PREFETCH_COMPLETE") return event.metadata;
        return null;
      },
      prefetchedArtwork: ({ event }) => {
        if (event.type === "PREFETCH_COMPLETE") return event.artworkUrl;
        return null;
      },
      prefetchedFirstTimestamp: ({ event }) => {
        if (event.type === "PREFETCH_COMPLETE") return event.firstTimestamp;
        return null;
      },
    }),

    setPreloadReady: assign({
      preloadedAudioReady: () => true,
    }),

    // INSTANT SWAP: Move prefetched → current (NO IPC!)
    swapPrefetchedToCurrent: assign(({ context }) => ({
      // Swap current ← prefetched
      currentMetadata: context.prefetchedMetadata,
      artwork: context.prefetchedArtwork,
      currentIndex: context.currentIndex + 1,
      duration: context.prefetchedMetadata?.duration || 0,

      // Clear prefetch state
      prefetchedMetadata: null,
      prefetchedArtwork: null,
      preloadedAudioReady: false,
      prefetchedFirstTimestamp: null,

      // Toggle audio element (A → B or B → A)
      activeAudioElement: context.activeAudioElement === "A" ? "B" : "A",

      // Reset Smart Play for new track
      smartPlay: {
        ...context.smartPlay,
        currentSectionIndex: 0,
        sectionStartTime:
          context.prefetchedFirstTimestamp ?? context.smartPlay.activePreset.timestamps[0] ?? 0,
      },
    })),

    clearPrefetch: assign({
      prefetchedMetadata: () => null,
      prefetchedArtwork: () => null,
      preloadedAudioReady: () => false,
      prefetchedFirstTimestamp: () => null,
    }),

    advanceToNextTrack: assign({
      currentIndex: ({ context }) => context.currentIndex + 1,
    }),

    // NEW: Session stats actions
    incrementLiked: assign({
      sessionStats: ({ context }) => ({
        ...context.sessionStats,
        liked: context.sessionStats.liked + 1,
      }),
    }),

    incrementDisliked: assign({
      sessionStats: ({ context }) => ({
        ...context.sessionStats,
        disliked: context.sessionStats.disliked + 1,
      }),
    }),

    incrementSkipped: assign({
      sessionStats: ({ context }) => ({
        ...context.sessionStats,
        skipped: context.sessionStats.skipped + 1,
      }),
    }),

    incrementEdited: assign({
      sessionStats: ({ context }) => ({
        ...context.sessionStats,
        edited: context.sessionStats.edited + 1,
      }),
    }),

    initializeSessionStats: assign({
      sessionStats: ({ context }) => ({
        total: context.tracks.length,
        liked: 0,
        disliked: 0,
        skipped: 0,
        edited: 0,
      }),
    }),
  },
}).createMachine({
  id: "player",
  initial: "idle",
  context: ({ input }) => ({
    ...initialContext,
    tracks: input?.tracks || [],
  }),
  states: {
    idle: {
      on: {
        LOAD_TRACK: "loadingTrack",
      },
    },

    loadingTrack: {
      on: {
        TRACK_LOADED: {
          target: "reviewing",
          actions: "setTrackMetadata",
        },
        LOAD_ERROR: {
          target: "errorLoading",
          actions: "setLoadError",
        },
      },
    },

    errorLoading: {
      on: {
        // Track decisions (guarded transitions - order is CRITICAL!)
        SKIP: [
          {
            guard: "isLastTrack",
            target: "done",
            actions: "incrementSkipped",
          },
          {
            guard: "canUseFastPath",
            target: "reviewing",
            actions: ["incrementSkipped", "swapPrefetchedToCurrent"],
          },
          {
            guard: "hasMoreTracks",
            target: "loadingTrack",
            actions: ["incrementSkipped", "advanceToNextTrack"],
          },
        ],
        QUIT: {
          target: "done",
          actions: "setDecision",
        },
      },
    },

    reviewing: {
      initial: "determiningMode",
      states: {
        determiningMode: {
          always: [
            {
              target: "smartPlayActive",
              guard: "smartPlayEnabled",
            },
            {
              target: "normalMode",
            },
          ],
        },

        // ============================================
        // SMART PLAY MODE (Primary review mode)
        // ============================================
        smartPlayActive: {
          initial: "seekingToSection",
          entry: "initSmartPlay",
          states: {
            seekingToSection: {
              entry: "seekToCurrentSection",
              on: {
                SEEK_COMPLETE: "playingSection",
              },
              // Auto-transition after seeking
              after: {
                100: "playingSection",
              },
            },
            playingSection: {
              entry: "startPlayback",
              on: {
                // Section navigation (Arrow keys)
                SMART_PLAY_NEXT: {
                  target: "seekingToSection",
                  guard: "hasNextSection",
                  actions: "incrementSection",
                },
                SMART_PLAY_PREV: {
                  target: "seekingToSection",
                  guard: "hasPrevSection",
                  actions: "decrementSection",
                },
                // Auto-advance when section duration elapsed
                SECTION_COMPLETE: [
                  {
                    target: "seekingToSection",
                    guard: "hasNextSection",
                    actions: "incrementSection",
                  },
                  { target: "allSectionsComplete" },
                ],
                // Pause/Resume (Space bar)
                PAUSE: "paused",
                // Replay from first section (R key)
                SMART_PLAY_REPLAY: {
                  target: "seekingToSection",
                  actions: "resetToFirstSection",
                },
                // Stop Smart Play entirely
                SMART_PLAY_STOP: "#player.reviewing.normalMode",
                // Time updates
                TIME_UPDATE: {
                  actions: "updateTime",
                },
                // Track decisions (guarded transitions - order is CRITICAL!)
                LIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementLiked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementLiked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementLiked", "advanceToNextTrack"],
                  },
                ],
                DISLIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementDisliked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementDisliked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementDisliked", "advanceToNextTrack"],
                  },
                ],
                SKIP: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementSkipped",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementSkipped", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementSkipped", "advanceToNextTrack"],
                  },
                ],
                EDIT: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementEdited",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementEdited", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementEdited", "advanceToNextTrack"],
                  },
                ],
                QUIT: {
                  target: "#player.done",
                  actions: "setDecision",
                },
                // Preset management
                PRESET_SELECT: {
                  actions: "selectPreset",
                },
              },
            },
            paused: {
              entry: "pausePlayback",
              on: {
                PLAY: "playingSection",
                // Navigation still works while paused
                SMART_PLAY_NEXT: {
                  target: "seekingToSection",
                  guard: "hasNextSection",
                  actions: "incrementSection",
                },
                SMART_PLAY_PREV: {
                  target: "seekingToSection",
                  guard: "hasPrevSection",
                  actions: "decrementSection",
                },
                SMART_PLAY_REPLAY: {
                  target: "seekingToSection",
                  actions: "resetToFirstSection",
                },
                SMART_PLAY_STOP: "#player.reviewing.normalMode",
                // Track decisions (guarded transitions - order is CRITICAL!)
                LIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementLiked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementLiked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementLiked", "advanceToNextTrack"],
                  },
                ],
                DISLIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementDisliked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementDisliked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementDisliked", "advanceToNextTrack"],
                  },
                ],
                SKIP: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementSkipped",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementSkipped", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementSkipped", "advanceToNextTrack"],
                  },
                ],
                EDIT: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementEdited",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementEdited", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementEdited", "advanceToNextTrack"],
                  },
                ],
                QUIT: {
                  target: "#player.done",
                  actions: "setDecision",
                },
                PRESET_SELECT: {
                  actions: "selectPreset",
                },
              },
            },
            allSectionsComplete: {
              entry: "pausePlayback",
              on: {
                SMART_PLAY_REPLAY: {
                  target: "seekingToSection",
                  actions: "resetToFirstSection",
                },
                SMART_PLAY_STOP: "#player.reviewing.normalMode",
                // Track decisions (guarded transitions - order is CRITICAL!)
                LIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementLiked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementLiked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementLiked", "advanceToNextTrack"],
                  },
                ],
                DISLIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementDisliked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementDisliked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementDisliked", "advanceToNextTrack"],
                  },
                ],
                SKIP: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementSkipped",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementSkipped", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementSkipped", "advanceToNextTrack"],
                  },
                ],
                EDIT: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementEdited",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementEdited", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementEdited", "advanceToNextTrack"],
                  },
                ],
                QUIT: {
                  target: "#player.done",
                  actions: "setDecision",
                },
                PRESET_SELECT: {
                  actions: "selectPreset",
                },
              },
            },
          },
        },

        // ============================================
        // NORMAL MODE (Full track playback)
        // ============================================
        normalMode: {
          initial: "idle",
          states: {
            idle: {
              on: {
                PLAY: {
                  target: "playing",
                  actions: "startPlayback",
                },
                SMART_PLAY_START: "#player.reviewing.smartPlayActive",
                SEEK: {
                  actions: "seekTo",
                },
                // Track decisions (guarded transitions - order is CRITICAL!)
                LIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementLiked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementLiked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementLiked", "advanceToNextTrack"],
                  },
                ],
                DISLIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementDisliked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementDisliked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementDisliked", "advanceToNextTrack"],
                  },
                ],
                SKIP: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementSkipped",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementSkipped", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementSkipped", "advanceToNextTrack"],
                  },
                ],
                EDIT: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementEdited",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementEdited", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementEdited", "advanceToNextTrack"],
                  },
                ],
                QUIT: {
                  target: "#player.done",
                  actions: "setDecision",
                },
              },
            },
            playing: {
              on: {
                PAUSE: {
                  target: "idle",
                  actions: "pausePlayback",
                },
                // Seek with arrow keys (plus/minus 5 seconds)
                SEEK_FORWARD: {
                  actions: "seekForward5s",
                },
                SEEK_BACKWARD: {
                  actions: "seekBackward5s",
                },
                SEEK: {
                  actions: "seekTo",
                },
                TIME_UPDATE: {
                  actions: "updateTime",
                },
                TRACK_ENDED: "idle",
                SMART_PLAY_START: "#player.reviewing.smartPlayActive",
                // Track decisions (guarded transitions - order is CRITICAL!)
                LIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementLiked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementLiked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementLiked", "advanceToNextTrack"],
                  },
                ],
                DISLIKE: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementDisliked",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementDisliked", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementDisliked", "advanceToNextTrack"],
                  },
                ],
                SKIP: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementSkipped",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementSkipped", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementSkipped", "advanceToNextTrack"],
                  },
                ],
                EDIT: [
                  {
                    guard: "isLastTrack",
                    target: "#player.done",
                    actions: "incrementEdited",
                  },
                  {
                    guard: "canUseFastPath",
                    target: "#player.reviewing",
                    actions: ["incrementEdited", "swapPrefetchedToCurrent"],
                  },
                  {
                    guard: "hasMoreTracks",
                    target: "#player.loadingTrack",
                    actions: ["incrementEdited", "advanceToNextTrack"],
                  },
                ],
                QUIT: {
                  target: "#player.done",
                  actions: "setDecision",
                },
              },
            },
          },
        },
      },
      // Prefetch event handlers (background loading of next track)
      on: {
        PREFETCH_COMPLETE: {
          actions: "setPrefetchedData",
        },
        AUDIO_PRELOAD_READY: {
          actions: "setPreloadReady",
        },
        CLEAR_PREFETCH: {
          actions: "clearPrefetch",
        },
      },
    },

    done: {
      // Session ended (quit)
      type: "final",
    },
  },
});

export type PlayerMachineState = typeof playerMachine;
