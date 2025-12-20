import { assign, setup } from "xstate";

// Context
export interface AudioContext {
  src: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  error: string | null;
}

// Events
export type AudioEvent =
  | { type: "LOAD"; src: string }
  | { type: "LOAD_SUCCESS"; duration: number }
  | { type: "LOAD_ERROR"; error: string }
  | { type: "PLAY" }
  | { type: "PAUSE" }
  | { type: "SEEK"; time: number }
  | { type: "TIME_UPDATE"; time: number }
  | { type: "ENDED" }
  | { type: "SET_VOLUME"; volume: number }
  | { type: "TOGGLE_MUTE" }
  | { type: "UNLOAD" };

const initialContext: AudioContext = {
  src: null,
  currentTime: 0,
  duration: 0,
  volume: 1,
  muted: false,
  error: null,
};

export const audioMachine = setup({
  types: {
    context: {} as AudioContext,
    events: {} as AudioEvent,
  },
  actions: {
    setSrc: assign({
      src: ({ event }) => {
        if (event.type === "LOAD") return event.src;
        return null;
      },
      currentTime: () => 0,
      duration: () => 0,
      error: () => null,
    }),
    setDuration: assign({
      duration: ({ event }) => {
        if (event.type === "LOAD_SUCCESS") return event.duration;
        return 0;
      },
    }),
    setError: assign({
      error: ({ event }) => {
        if (event.type === "LOAD_ERROR") return event.error;
        return null;
      },
    }),
    clearError: assign({
      error: () => null,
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
    setVolume: assign({
      volume: ({ event }) => {
        if (event.type === "SET_VOLUME")
          return Math.max(0, Math.min(1, event.volume));
        return 1;
      },
    }),
    toggleMute: assign({
      muted: ({ context }) => !context.muted,
    }),
    resetAudio: assign({
      src: () => null,
      currentTime: () => 0,
      duration: () => 0,
      error: () => null,
    }),
  },
}).createMachine({
  id: "audio",
  initial: "idle",
  context: initialContext,
  states: {
    idle: {
      on: {
        LOAD: {
          target: "loading",
          actions: "setSrc",
        },
      },
    },

    loading: {
      on: {
        LOAD_SUCCESS: {
          target: "ready",
          actions: "setDuration",
        },
        LOAD_ERROR: {
          target: "error",
          actions: "setError",
        },
        UNLOAD: {
          target: "idle",
          actions: "resetAudio",
        },
      },
    },

    ready: {
      on: {
        PLAY: "playing",
        SEEK: {
          actions: "seekTo",
        },
        LOAD: {
          target: "loading",
          actions: "setSrc",
        },
        UNLOAD: {
          target: "idle",
          actions: "resetAudio",
        },
        SET_VOLUME: {
          actions: "setVolume",
        },
        TOGGLE_MUTE: {
          actions: "toggleMute",
        },
      },
    },

    playing: {
      on: {
        PAUSE: "paused",
        ENDED: "ended",
        SEEK: {
          actions: "seekTo",
        },
        TIME_UPDATE: {
          actions: "updateTime",
        },
        LOAD: {
          target: "loading",
          actions: "setSrc",
        },
        UNLOAD: {
          target: "idle",
          actions: "resetAudio",
        },
        SET_VOLUME: {
          actions: "setVolume",
        },
        TOGGLE_MUTE: {
          actions: "toggleMute",
        },
      },
    },

    paused: {
      on: {
        PLAY: "playing",
        SEEK: {
          actions: "seekTo",
        },
        LOAD: {
          target: "loading",
          actions: "setSrc",
        },
        UNLOAD: {
          target: "idle",
          actions: "resetAudio",
        },
        SET_VOLUME: {
          actions: "setVolume",
        },
        TOGGLE_MUTE: {
          actions: "toggleMute",
        },
      },
    },

    ended: {
      on: {
        PLAY: "playing", // Replay
        SEEK: {
          target: "ready",
          actions: "seekTo",
        },
        LOAD: {
          target: "loading",
          actions: "setSrc",
        },
        UNLOAD: {
          target: "idle",
          actions: "resetAudio",
        },
      },
    },

    error: {
      on: {
        LOAD: {
          target: "loading",
          actions: ["clearError", "setSrc"],
        },
        UNLOAD: {
          target: "idle",
          actions: "resetAudio",
        },
      },
    },
  },
});

export type AudioMachineState = typeof audioMachine;
