import { useMachine } from "@xstate/react";

import { onboardingMachine } from "../machines/onboardingMachine";

export function useOnboardingMachine() {
  const [state, send] = useMachine(onboardingMachine);

  // Derived state helpers
  const isLoading = state.matches("loading");
  const isWelcome = state.matches("welcome");
  const isHints = state.matches("hints");
  const isCompleted = state.matches("completed");

  // Welcome step helpers
  const welcomeStep = isWelcome
    ? state.matches({ welcome: "step1" })
      ? 1
      : state.matches({ welcome: "step2" })
        ? 2
        : state.matches({ welcome: "step3" })
          ? 3
          : state.matches({ welcome: "step4" })
            ? 4
            : 0
    : 0;

  // Hint visibility
  const shouldShowKeyboardHint =
    isHints && state.context.hasSeenWelcome && !state.context.hasSeenKeyboardHints;
  const shouldShowSmartPlayHint =
    isHints && state.context.hasSeenWelcome && !state.context.hasSeenSmartPlayHint;
  const shouldShowFolderHint =
    isHints && state.context.hasSeenWelcome && !state.context.hasSeenFolderHint;

  // Actions
  const nextStep = () => send({ type: "NEXT_STEP" });
  const skip = () => send({ type: "SKIP" });
  const dismissHint = (hint: "keyboard" | "smartPlay" | "folder") =>
    send({ type: "DISMISS_HINT", hint });
  const resetOnboarding = () => send({ type: "RESET" });

  return {
    // State
    state,
    isLoading,
    isWelcome,
    isHints,
    isCompleted,
    welcomeStep,

    // Hint visibility
    shouldShowKeyboardHint,
    shouldShowSmartPlayHint,
    shouldShowFolderHint,

    // Context
    hasSeenWelcome: state.context.hasSeenWelcome,
    hasSeenKeyboardHints: state.context.hasSeenKeyboardHints,
    hasSeenSmartPlayHint: state.context.hasSeenSmartPlayHint,
    hasSeenFolderHint: state.context.hasSeenFolderHint,
    completedAt: state.context.completedAt,

    // Actions
    nextStep,
    skip,
    dismissHint,
    resetOnboarding,
  };
}
