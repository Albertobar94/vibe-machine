"use client";

import React from "react";

import { AudioController, useAudio } from "./audio-controller";
import { DecisionController, useDecision } from "./decision-controller";
import { SmartPlayController, useSmartPlay } from "./smartplay-controller";
import { TrackController, useTrack } from "./track-controller";
import type { PlayerControllerProps } from "./types";

// Re-exports for convenience
export { AudioController, useAudio } from "./audio-controller";
export { DecisionController, useDecision } from "./decision-controller";
export { SmartPlayController, useSmartPlay } from "./smartplay-controller";
export { TrackController, useTrack } from "./track-controller";
export * from "./types";

/**
 * Combined provider that wraps all player controllers in the correct order.
 *
 * Provider hierarchy (outer to inner):
 * 1. AudioController - Owns audio element, no dependencies
 * 2. TrackController - Receives pre-scanned tracks from appMachine (NO re-scanning)
 * 3. SmartPlayController - Depends on AudioController
 * 4. DecisionController - Depends on Track, Audio, SmartPlay
 */
export function PlayerController({
  sourcePath,
  destinationPath,
  tracks,
  trackIds,
  alreadyProcessed,
  onTrackDecided,
  onSessionEnd,
  sessionStats,
  children,
}: PlayerControllerProps) {
  return (
    <AudioController>
      <TrackController
        sourcePath={sourcePath}
        tracks={tracks}
        trackIds={trackIds}
        alreadyProcessed={alreadyProcessed}
      >
        <SmartPlayController>
          <DecisionController
            destinationPath={destinationPath}
            onTrackDecided={onTrackDecided}
            onSessionEnd={onSessionEnd}
            sessionStats={sessionStats}
          >
            {children}
          </DecisionController>
        </SmartPlayController>
      </TrackController>
    </AudioController>
  );
}

/**
 * Hook that provides all controller contexts at once.
 * Useful for components that need access to multiple controllers.
 */
export function usePlayerController() {
  const track = useTrack();
  const audio = useAudio();
  const smartPlay = useSmartPlay();
  const decision = useDecision();

  return {
    track,
    audio,
    smartPlay,
    decision,
  };
}
