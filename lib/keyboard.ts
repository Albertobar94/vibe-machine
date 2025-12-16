import { useEffect } from "react";
import { Decision } from "@/components/player-interface";

export function useKeyboardShortcuts(
  onDecision: (decision: Decision) => void,
  onReplay: () => void,
  hasDestination: boolean,
  hasArtwork: boolean
) {
  useEffect(() => {
    const handleKeyPress = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();

      switch (key) {
        case "a":
          if (hasDestination && hasArtwork) {
            onDecision("like_with_artwork");
          }
          break;
        case "l":
          if (hasDestination) {
            onDecision("like_without_artwork");
          }
          break;
        case "k":
          onDecision("keep_in_place");
          break;
        case "x":
          if (hasArtwork) {
            onDecision("keep_in_place_no_art");
          }
          break;
        case "d":
          onDecision("dislike");
          break;
        case "s":
          onDecision("skip");
          break;
        case "r":
          onReplay();
          break;
        case "q":
          onDecision("quit");
          break;
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [onDecision, onReplay, hasDestination, hasArtwork]);
}


