/**
 * RAF-based audio crossfade utility for instant track switching
 *
 * Performs a smooth volume transition between two audio elements using requestAnimationFrame.
 * Non-blocking, returns immediately while crossfade runs in background.
 *
 * @param fromElement - Currently playing audio element to fade out
 * @param toElement - Preloaded audio element to fade in
 * @param durationMs - Crossfade duration in milliseconds (default: 100ms)
 *
 * @example
 * ```typescript
 * const activeAudio = audioRef.current;
 * const preloadedAudio = audioRefB.current;
 *
 * // Start crossfade (non-blocking, ~5ms to initiate)
 * crossfade(activeAudio, preloadedAudio, 100);
 * ```
 */
export function crossfade(
  fromElement: HTMLAudioElement | null,
  toElement: HTMLAudioElement | null,
  durationMs: number = 100
): void {
  // Guard: both elements must exist
  if (!fromElement || !toElement) {
    console.warn("[Crossfade] Missing audio element(s), skipping crossfade");
    return;
  }

  const startTime = performance.now();
  const fromStartVolume = fromElement.volume;

  // Pre-seek toElement should already be done by prefetch logic
  // toElement.currentTime should already be set to Smart Play timestamp or 0:00

  // Start playback of target element at volume 0
  toElement.volume = 0;
  toElement.play().catch((error) => {
    console.error("[Crossfade] Failed to play target audio:", error);
  });

  /**
   * RAF loop - handles smooth volume transitions
   * Uses ease-in-out curve for natural crossfade
   */
  function tick(currentTime: number) {
    // Guard: elements must still exist
    if (!fromElement || !toElement) return;

    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / durationMs, 1);

    // Ease-in-out curve for smooth transition
    // Formula: progress < 0.5 ? 2p² : 1 - (-2p + 2)² / 2
    const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;

    // Apply inverse volume curves (one goes down, one goes up)
    fromElement.volume = fromStartVolume * (1 - eased);
    toElement.volume = eased;

    if (progress < 1) {
      // Continue animation
      requestAnimationFrame(tick);
    } else {
      // Crossfade complete - cleanup
      fromElement.pause();
      fromElement.volume = 1; // Reset for next use
      toElement.volume = 1; // Ensure full volume

      console.log(`[Crossfade] Complete (${durationMs}ms)`);
    }
  }

  // Start RAF loop
  requestAnimationFrame(tick);
}

/**
 * Helper: Convert base64 string to Blob for better memory performance
 * Used when converting artwork from Tauri backend to Blob URLs
 *
 * @param base64 - Base64 encoded string (without data URI prefix)
 * @param mimeType - MIME type of the data (e.g., 'image/jpeg')
 * @returns Blob object
 */
export function base64ToBlob(base64: string, mimeType: string = "image/jpeg"): Blob {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);

  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }

  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}

/**
 * Helper: Detect MIME type from base64 header
 * Common image signatures:
 * - JPEG: /9j/ (FFD8FF in hex)
 * - PNG: iVBORw (89504E47 in hex)
 * - WebP: UklGR (52494646 in hex, starts with RIFF)
 * - GIF: R0lGOD (47494638 in hex)
 */
export function detectMimeType(base64: string): string {
  if (base64.startsWith("/9j/")) return "image/jpeg";
  if (base64.startsWith("iVBORw")) return "image/png";
  if (base64.startsWith("UklGR")) return "image/webp";
  if (base64.startsWith("R0lGOD")) return "image/gif";

  // Default fallback
  return "image/jpeg";
}
