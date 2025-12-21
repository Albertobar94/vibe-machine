import { assign, setup } from "xstate";

const ONBOARDING_STORAGE_KEY = "vibe-machine-onboarding";

export interface OnboardingContext {
  hasSeenWelcome: boolean;
  hasSeenKeyboardHints: boolean;
  hasSeenSmartPlayHint: boolean;
  hasSeenFolderHint: boolean;
  completedAt: string | null;
}

export type OnboardingEvent =
  | { type: "LOAD_STATE" }
  | { type: "MARK_WELCOME_SEEN" }
  | { type: "MARK_KEYBOARD_HINTS_SEEN" }
  | { type: "MARK_SMART_PLAY_HINT_SEEN" }
  | { type: "MARK_FOLDER_HINT_SEEN" }
  | { type: "NEXT_STEP" }
  | { type: "SKIP" }
  | { type: "RESET" }
  | { type: "DISMISS_HINT"; hint: "keyboard" | "smartPlay" | "folder" };

const initialContext: OnboardingContext = {
  hasSeenWelcome: false,
  hasSeenKeyboardHints: false,
  hasSeenSmartPlayHint: false,
  hasSeenFolderHint: false,
  completedAt: null,
};

// Load state from localStorage
function loadState(): OnboardingContext {
  if (typeof window === "undefined") return initialContext;
  try {
    const stored = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (stored) {
      return { ...initialContext, ...JSON.parse(stored) };
    }
  } catch {
    // Ignore parse errors
  }
  return initialContext;
}

// Save state to localStorage
function saveState(context: OnboardingContext): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(context));
  } catch {
    // Ignore storage errors
  }
}

export const onboardingMachine = setup({
  types: {
    context: {} as OnboardingContext,
    events: {} as OnboardingEvent,
  },
  guards: {
    isFirstRun: ({ context }) => !context.hasSeenWelcome,
    hasCompletedOnboarding: ({ context }) =>
      context.hasSeenWelcome &&
      context.hasSeenKeyboardHints &&
      context.hasSeenSmartPlayHint &&
      context.hasSeenFolderHint,
    shouldShowKeyboardHint: ({ context }) =>
      context.hasSeenWelcome && !context.hasSeenKeyboardHints,
    shouldShowSmartPlayHint: ({ context }) =>
      context.hasSeenWelcome && !context.hasSeenSmartPlayHint,
    shouldShowFolderHint: ({ context }) =>
      context.hasSeenWelcome && !context.hasSeenFolderHint,
  },
  actions: {
    loadFromStorage: assign(() => loadState()),
    saveToStorage: ({ context }) => saveState(context),
    markWelcomeSeen: assign({
      hasSeenWelcome: () => true,
    }),
    markKeyboardHintsSeen: assign({
      hasSeenKeyboardHints: () => true,
    }),
    markSmartPlayHintSeen: assign({
      hasSeenSmartPlayHint: () => true,
    }),
    markFolderHintSeen: assign({
      hasSeenFolderHint: () => true,
    }),
    markCompleted: assign({
      completedAt: () => new Date().toISOString(),
    }),
    resetOnboarding: assign(() => initialContext),
  },
}).createMachine({
  id: "onboarding",
  initial: "loading",
  context: initialContext,
  states: {
    loading: {
      entry: "loadFromStorage",
      always: [
        { target: "completed", guard: "hasCompletedOnboarding" },
        { target: "welcome", guard: "isFirstRun" },
        { target: "hints" },
      ],
    },

    welcome: {
      initial: "step1",
      states: {
        step1: {
          on: {
            NEXT_STEP: "step2",
            SKIP: "#onboarding.hints",
          },
        },
        step2: {
          on: {
            NEXT_STEP: "step3",
            SKIP: "#onboarding.hints",
          },
        },
        step3: {
          on: {
            NEXT_STEP: "step4",
            SKIP: "#onboarding.hints",
          },
        },
        step4: {
          on: {
            NEXT_STEP: {
              target: "#onboarding.hints",
              actions: ["markWelcomeSeen", "saveToStorage"],
            },
            SKIP: {
              target: "#onboarding.hints",
              actions: ["markWelcomeSeen", "saveToStorage"],
            },
          },
        },
      },
      on: {
        MARK_WELCOME_SEEN: {
          target: "hints",
          actions: ["markWelcomeSeen", "saveToStorage"],
        },
      },
    },

    hints: {
      on: {
        DISMISS_HINT: [
          {
            guard: ({ event }) => event.hint === "keyboard",
            actions: ["markKeyboardHintsSeen", "saveToStorage"],
          },
          {
            guard: ({ event }) => event.hint === "smartPlay",
            actions: ["markSmartPlayHintSeen", "saveToStorage"],
          },
          {
            guard: ({ event }) => event.hint === "folder",
            actions: ["markFolderHintSeen", "saveToStorage"],
          },
        ],
        MARK_KEYBOARD_HINTS_SEEN: {
          actions: ["markKeyboardHintsSeen", "saveToStorage"],
        },
        MARK_SMART_PLAY_HINT_SEEN: {
          actions: ["markSmartPlayHintSeen", "saveToStorage"],
        },
        MARK_FOLDER_HINT_SEEN: {
          actions: ["markFolderHintSeen", "saveToStorage"],
        },
      },
      always: [
        {
          target: "completed",
          guard: "hasCompletedOnboarding",
          actions: ["markCompleted", "saveToStorage"],
        },
      ],
    },

    completed: {
      on: {
        RESET: {
          target: "welcome",
          actions: ["resetOnboarding", "saveToStorage"],
        },
      },
    },
  },
});

export type OnboardingMachineState = typeof onboardingMachine;
