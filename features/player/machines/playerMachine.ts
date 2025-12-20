import { assign, setup } from "xstate";
import type {
  TrackMetadata,
  Decision,
  SmartPlayPreset,
  SmartPlaySettings,
} from "../types";
import { BUILT_IN_PRESETS, DEFAULT_SMART_PLAY_SETTINGS } from "../types";

// Context
export interface PlayerContext {
  // Track data
  tracks: string[];
  currentIndex: number;
  currentMetadata: TrackMetadata | null;
  artwork: string | null;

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

  // Error
  error: string | null;
}

// Events
export type PlayerEvent =
  // Track loading
  | { type: "LOAD_TRACK"; trackPath: string }
  | { type: "TRACK_LOADED"; metadata: TrackMetadata; artwork: string | null }
  | { type: "LOAD_ERROR"; error: string }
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

const getPresetById = (
  presets: SmartPlayPreset[],
  id: string
): SmartPlayPreset => {
  return presets.find((p) => p.id === id) || BUILT_IN_PRESETS[0];
};

const initialContext: PlayerContext = {
  tracks: [],
  currentIndex: 0,
  currentMetadata: null,
  artwork: null,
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
  error: null,
};

export const playerMachine = setup({
  types: {
    context: {} as PlayerContext,
    events: {} as PlayerEvent,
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
      currentTime: ({ context }) =>
        Math.min(context.currentTime + 5, context.duration),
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
          sectionStartTime:
            context.smartPlay.activePreset.timestamps[newIndex] || 0,
        };
      },
    }),
    decrementSection: assign({
      smartPlay: ({ context }) => {
        const newIndex = Math.max(0, context.smartPlay.currentSectionIndex - 1);
        return {
          ...context.smartPlay,
          currentSectionIndex: newIndex,
          sectionStartTime:
            context.smartPlay.activePreset.timestamps[newIndex] || 0,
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
        const preset = getPresetById(
          context.smartPlay.settings.presets,
          event.presetId
        );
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
          p.id === event.presetId && !p.isBuiltIn
            ? { ...p, ...event.changes }
            : p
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
        const original = context.smartPlay.settings.presets.find(
          (p) => p.id === event.presetId
        );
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
  },
}).createMachine({
  id: "player",
  initial: "idle",
  context: initialContext,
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
        SKIP: {
          target: "decided",
          actions: "setDecision",
        },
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
                // Track decisions
                LIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                DISLIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                SKIP: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                EDIT: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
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
                // Track decisions
                LIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                DISLIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                SKIP: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                EDIT: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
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
                LIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                DISLIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                SKIP: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                EDIT: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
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
                LIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                DISLIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                SKIP: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                EDIT: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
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
                LIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                DISLIKE: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                SKIP: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                EDIT: {
                  target: "#player.decided",
                  actions: "setDecision",
                },
                QUIT: {
                  target: "#player.done",
                  actions: "setDecision",
                },
              },
            },
          },
        },
      },
    },

    decided: {
      // Track decision made, waiting for next track or completion
      entry: "pausePlayback",
      type: "final",
    },

    done: {
      // Session ended (quit)
      type: "final",
    },
  },
});

export type PlayerMachineState = typeof playerMachine;
