import { assign, setup } from "xstate";

import type { SessionMode } from "@/lib/types";

import type { ScanResult, SessionStats } from "../types";
import { INITIAL_SESSION_STATS } from "../types";

// Re-export SessionMode for backwards compatibility
export type { SessionMode } from "@/lib/types";

// Context
export interface AppContext {
  sourceFolder: string | null;
  destFolder: string | null; // Optional: if null, LIKE = "Keep" (no move)
  editFolder: string | null; // Optional: for EDIT action
  sessionMode: SessionMode; // "curate" = like keeps in place, "dig" = like moves to dest
  tracks: string[];
  trackIds: string[]; // SHA256 hashes of filepaths for cache lookup
  alreadyProcessed: number; // Count of already processed tracks
  currentTrackIndex: number;
  sessionStats: SessionStats;
  error: string | null;
}

// Events
export type AppEvent =
  | { type: "SELECT_SOURCE"; folder: string }
  | { type: "SELECT_DEST"; folder: string }
  | { type: "CLEAR_DEST" }
  | { type: "SELECT_EDIT"; folder: string }
  | { type: "CLEAR_EDIT" }
  | { type: "START_SESSION" }
  | { type: "SCAN_SUCCESS"; result: ScanResult }
  | { type: "SCAN_ERROR"; error: string }
  | { type: "SCAN_PROGRESS"; found: number }
  | { type: "SESSION_COMPLETE" }
  | { type: "QUIT_SESSION" }
  | { type: "RESTART" }
  | { type: "RETRY_SCAN" }
  | {
      type: "TRACK_DECIDED";
      decision: "like" | "dislike" | "skip" | "edit";
      hasArtwork?: boolean;
      inPlace?: boolean;
    }
  | {
      type: "UPDATE_SESSION_STATS";
      stats: {
        total: number;
        liked: number;
        disliked: number;
        skipped: number;
      };
    }
  | { type: "SET_SESSION_MODE"; mode: SessionMode };

const initialContext: AppContext = {
  sourceFolder: null,
  destFolder: null,
  editFolder: null,
  sessionMode: "dig", // Default to "dig" mode (move to destination)
  tracks: [],
  trackIds: [],
  alreadyProcessed: 0,
  currentTrackIndex: 0,
  sessionStats: INITIAL_SESSION_STATS,
  error: null,
};

export const appMachine = setup({
  types: {
    context: {} as AppContext,
    events: {} as AppEvent,
  },
  guards: {
    hasSourceFolder: ({ context }) => context.sourceFolder !== null,
    hasMoreTracks: ({ context }) => context.currentTrackIndex < context.tracks.length - 1,
    // Check the event result, not context (since action hasn't run yet)
    hasTracks: ({ event }) => {
      if (event.type === "SCAN_SUCCESS") {
        return event.result.tracks.length > 0;
      }
      return false;
    },
  },
  actions: {
    setSourceFolder: assign({
      sourceFolder: ({ event }) => {
        if (event.type === "SELECT_SOURCE") return event.folder;
        return null;
      },
    }),
    setDestFolder: assign({
      destFolder: ({ event }) => {
        if (event.type === "SELECT_DEST") return event.folder;
        return null;
      },
    }),
    clearDestFolder: assign({
      destFolder: () => null,
    }),
    setEditFolder: assign({
      editFolder: ({ event }) => {
        if (event.type === "SELECT_EDIT") return event.folder;
        return null;
      },
    }),
    clearEditFolder: assign({
      editFolder: () => null,
    }),
    setScanResult: assign({
      tracks: ({ event }) => {
        if (event.type === "SCAN_SUCCESS") return event.result.tracks;
        return [];
      },
      trackIds: ({ event }) => {
        if (event.type === "SCAN_SUCCESS") return event.result.trackIds;
        return [];
      },
      alreadyProcessed: ({ event }) => {
        if (event.type === "SCAN_SUCCESS") return event.result.alreadyLiked;
        return 0;
      },
      sessionStats: ({ context, event }) => {
        if (event.type === "SCAN_SUCCESS") {
          return {
            ...context.sessionStats,
            total: event.result.tracks.length,
          };
        }
        return context.sessionStats;
      },
    }),
    setScanError: assign({
      error: ({ event }) => {
        if (event.type === "SCAN_ERROR") return event.error;
        return null;
      },
    }),
    clearError: assign({
      error: () => null,
    }),
    updateStats: assign({
      sessionStats: ({ context, event }) => {
        if (event.type !== "TRACK_DECIDED") return context.sessionStats;

        const stats = { ...context.sessionStats };
        const { decision, hasArtwork, inPlace } = event;

        switch (decision) {
          case "like":
            stats.liked++;
            if (inPlace) {
              stats.likedInPlace++;
              if (!hasArtwork) stats.likedInPlaceNoArt++;
            } else {
              if (hasArtwork) stats.likedWithArtwork++;
              else stats.likedWithoutArtwork++;
            }
            break;
          case "dislike":
            stats.disliked++;
            break;
          case "skip":
            stats.skipped++;
            break;
          case "edit":
            stats.edited++;
            break;
        }

        return stats;
      },
    }),
    incrementTrackIndex: assign({
      currentTrackIndex: ({ context }) => context.currentTrackIndex + 1,
    }),
    resetSession: assign({
      tracks: () => [],
      trackIds: () => [],
      alreadyProcessed: () => 0,
      currentTrackIndex: () => 0,
      sessionStats: () => INITIAL_SESSION_STATS,
      error: () => null,
    }),
    updateSessionStats: assign({
      sessionStats: ({ context, event }) => {
        if (event.type !== "UPDATE_SESSION_STATS") return context.sessionStats;
        return {
          ...context.sessionStats,
          total: event.stats.total,
          liked: event.stats.liked,
          disliked: event.stats.disliked,
          skipped: event.stats.skipped,
        };
      },
    }),
    setSessionMode: assign({
      sessionMode: ({ event }) => {
        if (event.type === "SET_SESSION_MODE") return event.mode;
        return "dig";
      },
    }),
  },
}).createMachine({
  id: "app",
  initial: "setup",
  context: initialContext,
  states: {
    setup: {
      initial: "idle",
      states: {
        idle: {
          on: {
            SELECT_SOURCE: {
              actions: "setSourceFolder",
            },
            SELECT_DEST: {
              actions: "setDestFolder",
            },
            CLEAR_DEST: {
              actions: "clearDestFolder",
            },
            SELECT_EDIT: {
              actions: "setEditFolder",
            },
            CLEAR_EDIT: {
              actions: "clearEditFolder",
            },
            SET_SESSION_MODE: {
              actions: "setSessionMode",
            },
            START_SESSION: {
              target: "scanning",
              guard: "hasSourceFolder",
            },
          },
        },
        scanning: {
          on: {
            SCAN_SUCCESS: [
              {
                target: "#app.playing",
                guard: "hasTracks",
                actions: "setScanResult",
              },
              {
                target: "noTracks",
                actions: "setScanResult",
              },
            ],
            SCAN_ERROR: {
              target: "error",
              actions: "setScanError",
            },
          },
        },
        noTracks: {
          on: {
            RESTART: {
              target: "idle",
              actions: "resetSession",
            },
          },
        },
        error: {
          on: {
            RETRY_SCAN: {
              target: "scanning",
              actions: "clearError",
            },
            RESTART: {
              target: "idle",
              actions: "resetSession",
            },
          },
        },
      },
    },

    playing: {
      on: {
        TRACK_DECIDED: [
          {
            target: "playing",
            guard: "hasMoreTracks",
            actions: ["updateStats", "incrementTrackIndex"],
          },
          {
            target: "summary",
            actions: "updateStats",
          },
        ],
        UPDATE_SESSION_STATS: {
          actions: "updateSessionStats",
        },
        QUIT_SESSION: {
          target: "summary",
        },
      },
    },

    summary: {
      on: {
        RESTART: {
          target: "setup.idle",
          actions: "resetSession",
        },
      },
    },
  },
});
