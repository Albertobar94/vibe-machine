import { useMachine } from "@xstate/react";

import { logger } from "@/lib/logger";
import { clearCache, scanFolder } from "@/lib/tauri";
import { showToast } from "@/lib/toast";

import { appMachine, type SessionMode } from "../machines/appMachine";

export function useAppMachine() {
  const [state, send] = useMachine(appMachine);

  // Derived state helpers
  const isSetup = state.matches("setup");
  const isScanning = state.matches({ setup: "scanning" });
  const isError = state.matches({ setup: "error" });
  const isNoTracks = state.matches({ setup: "noTracks" });
  const isPlaying = state.matches("playing");
  const isSummary = state.matches("summary");

  // Actions
  const selectSource = (folder: string) => {
    send({ type: "SELECT_SOURCE", folder });
  };

  const selectDest = (folder: string) => {
    send({ type: "SELECT_DEST", folder });
  };

  const clearDest = () => {
    send({ type: "CLEAR_DEST" });
  };

  const selectEdit = (folder: string) => {
    send({ type: "SELECT_EDIT", folder });
  };

  const clearEdit = () => {
    send({ type: "CLEAR_EDIT" });
  };

  const setSessionMode = (mode: SessionMode) => {
    send({ type: "SET_SESSION_MODE", mode });
  };

  const startSession = async (sourceFolderPath?: string | null, shuffle: boolean = false) => {
    logger.info("session", "========== START SESSION ==========");
    logger.info("session", "startSession called", { folder: sourceFolderPath });

    // Prevent multiple concurrent scans
    if (isScanning) {
      logger.debug("session", "Already scanning, ignoring duplicate startSession call");
      return;
    }

    // Use passed parameter or fall back to state (state may be stale, so prefer parameter)
    const folderToScan = sourceFolderPath ?? state.context.sourceFolder;

    if (!folderToScan) {
      logger.debug("session", "No folder to scan, aborting");
      return;
    }

    // Clear Rust cache when starting a new session (new folder = new tracks)
    logger.debug("session", "Clearing cache before scan...");
    clearCache()?.catch((err) => logger.error("session", "Failed to clear cache", { error: err }));

    // Send START_SESSION event - guard will check if sourceFolder is set in machine context
    logger.debug("session", "Sending START_SESSION event to machine");
    send({ type: "START_SESSION" });

    // Timeout ID for cleanup
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    try {
      logger.info("session", "Starting folder scan...");
      const scanStart = performance.now();
      const scanPromise = scanFolder(folderToScan, shuffle);
      const timeoutMs = 45000; // 45 seconds

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(
            new Error(
              `Scan timeout: folder scan took longer than ${Math.round(
                timeoutMs / 1000
              )} seconds. The folder may be very large or the scan may be stuck. Please try a smaller folder.`
            )
          );
        }, timeoutMs);
      });

      const result = await Promise.race([scanPromise, timeoutPromise]);
      const scanElapsed = (performance.now() - scanStart).toFixed(1);

      // Clear timeout on success - IMPORTANT: must happen before sending event
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }

      logger.info("session", "Scan complete", {
        tracks: result.tracks.length,
        durationMs: scanElapsed,
        alreadyProcessed: result.alreadyLiked,
        ignored: result.ignored,
      });
      logger.debug("session", "Sending SCAN_SUCCESS event to machine");
      send({ type: "SCAN_SUCCESS", result });
    } catch (error) {
      // Clear timeout on error too
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }

      const errorMessage = error instanceof Error ? error.message : "Failed to scan folder";
      logger.error("session", "scanFolder error", { error });
      showToast.scanError(errorMessage);
      send({
        type: "SCAN_ERROR",
        error: errorMessage,
      });
    }
  };

  const trackDecided = (
    decision: "like" | "dislike" | "skip" | "edit",
    hasArtwork?: boolean,
    inPlace?: boolean
  ) => {
    send({ type: "TRACK_DECIDED", decision, hasArtwork, inPlace });
  };

  const quitSession = () => {
    send({ type: "QUIT_SESSION" });
  };

  const updateSessionStats = (stats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  }) => {
    send({ type: "UPDATE_SESSION_STATS", stats });
  };

  const restart = () => {
    send({ type: "RESTART" });
  };

  const retryScan = () => {
    send({ type: "RETRY_SCAN" });
  };

  return {
    // State
    state,

    // Derived state
    isSetup,
    isScanning,
    isError,
    isNoTracks,
    isPlaying,
    isSummary,

    // Context
    sourceFolder: state.context.sourceFolder,
    destFolder: state.context.destFolder,
    editFolder: state.context.editFolder,
    sessionMode: state.context.sessionMode,
    tracks: state.context.tracks,
    trackIds: state.context.trackIds,
    alreadyProcessed: state.context.alreadyProcessed,
    currentTrackIndex: state.context.currentTrackIndex,
    currentTrack: state.context.tracks[state.context.currentTrackIndex] || null,
    sessionStats: state.context.sessionStats,
    error: state.context.error,

    // Actions
    selectSource,
    selectDest,
    clearDest,
    selectEdit,
    clearEdit,
    setSessionMode,
    startSession,
    trackDecided,
    quitSession,
    restart,
    retryScan,
    updateSessionStats,
  };
}
