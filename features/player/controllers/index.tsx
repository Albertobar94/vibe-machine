"use client";

import React from "react";

import { AudioController } from "./audio-controller";
import { DecisionController } from "./decision-controller";
import { SmartPlayController } from "./smartplay-controller";
import { TrackController } from "./track-controller";
import type { PlayerControllerProps } from "./types";

// Re-exports for convenience (hooks only - Controllers are used internally)
export { useAudio } from "./audio-controller";
export { useDecision } from "./decision-controller";
export { useSmartPlay } from "./smartplay-controller";
export { useTrack } from "./track-controller";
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
  sessionMode,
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
            sessionMode={sessionMode}
          >
            {children}
          </DecisionController>
        </SmartPlayController>
      </TrackController>
    </AudioController>
  );
}
