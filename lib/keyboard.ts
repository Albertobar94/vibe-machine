import { useEffect } from "react";

import type { Decision } from "@/features/player/types";

import { isFeatureEnabled } from "./feature-flags";

export function useKeyboardShortcuts(
  onDecision: (decision: Decision) => void,
  onReplay: () => void,
  hasDestination: boolean,
  audioRef: React.RefObject<HTMLAudioElement>,
  smartPlayActive?: boolean,
  onSmartPlayNext?: () => void,
  onSmartPlayPrev?: () => void,
  hasEditFolder?: boolean,
  onRemoveArtwork?: () => void,
  onOpenGenreEditor?: () => void
) {
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      // Ignore if user is typing in an input or textarea
      const target = event.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
        return;
      }

      const key = event.key.toLowerCase();
      let handled = false;

      switch (key) {
        case " ": // Space bar for pause/resume Smart Play only
          if (audioRef.current) {
            // Space bar only pauses/resumes - does NOT stop Smart Play
            // Smart Play can only be stopped by clicking the "Stop Smart Play" button
            if (audioRef.current.paused) {
              audioRef.current.play().catch(console.error);
            } else {
              audioRef.current.pause();
            }
            handled = true;
          }
          break;
        case "a":
          // A for Like/Move or Keep (depending on destination)
          onDecision("like");
          handled = true;
          break;
        case "e":
          // E for Edit (only if edit folder and feature flag is enabled)
          if (hasEditFolder && isFeatureEnabled("editFolder")) {
            onDecision("edit");
            handled = true;
          }
          break;
        case "x":
          // X for Remove Artwork
          if (onRemoveArtwork) {
            onRemoveArtwork();
            handled = true;
          }
          break;
        case "s":
          onDecision("skip");
          handled = true;
          break;
        case "d":
          onDecision("dislike");
          handled = true;
          break;
        case "g":
          // G for Genre editing
          if (onOpenGenreEditor) {
            onOpenGenreEditor();
            handled = true;
          }
          break;
        case "r":
          // Only replay if Smart Play is active
          if (smartPlayActive) {
            onReplay();
            handled = true;
          }
          break;
        case "q":
          onDecision("quit");
          handled = true;
          break;
        case "arrowleft":
          if (smartPlayActive && onSmartPlayPrev) {
            // Smart Play: go to previous section
            onSmartPlayPrev();
            handled = true;
          } else if (audioRef.current) {
            // Normal mode: seek backward 5 seconds
            audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 5);
            handled = true;
          }
          break;
        case "arrowright":
          if (smartPlayActive && onSmartPlayNext) {
            // Smart Play: go to next section
            onSmartPlayNext();
            handled = true;
          } else if (audioRef.current) {
            // Normal mode: seek forward 5 seconds
            const newTime = audioRef.current.currentTime + 5;
            // Ensure we don't seek past duration to prevent playback stopping
            if (newTime < audioRef.current.duration) {
              audioRef.current.currentTime = newTime;
            }
            handled = true;
          }
          break;
      }

      if (handled) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("keydown", handleKeyPress, true);
    return () => window.removeEventListener("keydown", handleKeyPress, true);
  }, [
    onDecision,
    onReplay,
    hasDestination,
    audioRef,
    smartPlayActive,
    onSmartPlayNext,
    onSmartPlayPrev,
    hasEditFolder,
    onRemoveArtwork,
    onOpenGenreEditor,
  ]);
}
