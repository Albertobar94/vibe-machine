"use client";

import { useState, lazy, Suspense } from "react";
import { FolderSelector, SessionSummary, useAppMachine } from "@/features/session";
import { PlayerInterface, AnimatedBackground } from "@/features/player";
import { Settings, History, Music } from "lucide-react";

// Lazy load heavy modal components for better initial load performance
const SettingsModal = lazy(() =>
  import("@/features/settings").then((mod) => ({ default: mod.SettingsModal }))
);
const HistoryView = lazy(() =>
  import("@/features/settings").then((mod) => ({ default: mod.HistoryView }))
);

export default function Home() {
  // XState machine for app state management
  const {
    isSetup,
    isPlaying,
    isSummary,
    isError,
    isNoTracks,
    isScanning,
    sourceFolder,
    destFolder,
    sessionStats,
    error,
    selectSource,
    selectDest,
    startSession,
    quitSession,
    restart,
    retryScan,
    updateSessionStats,
  } = useAppMachine();

  // UI-only state (modals)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Handler for FolderSelector - bridges to XState
  const handleStart = async (source: string, destination: string) => {
    selectSource(source);
    if (destination) {
      selectDest(destination);
    }
    // startSession triggers scanning and transitions to playing state
    // Pass source directly to avoid stale state issue
    await startSession(source);
  };

  // Handler for PlayerInterface session end
  const handleSessionEnd = (finalStats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  }) => {
    // Update the app machine's stats with the final stats from PlayerInterface
    updateSessionStats(finalStats);
    // Then transition to summary
    quitSession();
  };

  // Handler for going back to setup
  const handleBack = () => {
    restart();
  };

  // Handler for restarting session
  const handleRestart = () => {
    restart();
  };

  // Convert SessionStats to the format expected by SessionSummary
  const summaryStats = {
    total: sessionStats.total,
    liked: sessionStats.liked,
    disliked: sessionStats.disliked,
    skipped: sessionStats.skipped,
  };

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{ backgroundColor: "var(--theme-bg)" }}
    >
      {/* Animated Background - Only on setup and summary screens */}
      {(isSetup || isSummary) && <AnimatedBackground artworkUrl={null} />}

      {/* Skip to main content link for accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Fixed Header with Logo and Buttons */}
      <header
        className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b"
        style={{
          backgroundColor: "var(--theme-bg)",
          borderColor: "var(--theme-border)",
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: "var(--theme-primary)" }}
          >
            <Music className="w-4 h-4 text-black" />
          </div>
          <span
            className="font-bold text-sm tracking-wide hidden sm:block"
            style={{ color: "var(--theme-primary)" }}
          >
            VIBE MACHINE
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* History Button */}
          <button
            onClick={() => setHistoryOpen(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border transition-all hover:bg-white/5 focus:outline-none focus:ring-2"
            style={
              {
                borderColor: "var(--theme-border)",
                "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
              } as React.CSSProperties
            }
            title="View History"
            aria-label="View track history"
          >
            <History className="w-4 h-4 text-theme-muted" />
            <span className="text-sm text-theme-muted hidden sm:inline">History</span>
          </button>

          {/* Settings Button */}
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border transition-all hover:bg-white/5 focus:outline-none focus:ring-2"
            style={
              {
                borderColor: "var(--theme-border)",
                "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
              } as React.CSSProperties
            }
            title="Settings"
            aria-label="Open settings"
          >
            <Settings className="w-4 h-4 text-theme-muted" />
            <span className="text-sm text-theme-muted hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      {/* Modals - Lazy loaded with Suspense */}
      <Suspense fallback={null}>
        {settingsOpen && (
          <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
        )}
        {historyOpen && (
          <HistoryView
            isOpen={historyOpen}
            onClose={() => setHistoryOpen(false)}
            folder={sourceFolder || undefined}
          />
        )}
      </Suspense>

      {/* Main Content */}
      <main id="main-content" className="flex-1 min-h-0 overflow-hidden">
        {isSetup && !isError && !isNoTracks && !isScanning && (
          <FolderSelector onStart={handleStart} />
        )}

        {isScanning && (
          <div className="flex items-center justify-center min-h-[calc(100vh-60px)] p-4">
            <div className="text-center space-y-4">
              <div className="animate-spin w-12 h-12 border-4 border-theme-primary border-t-transparent rounded-full mx-auto" />
              <p className="text-theme-muted">Scanning folder for audio files...</p>
            </div>
          </div>
        )}

        {isError && (
          <div
            className="flex items-center justify-center min-h-[calc(100vh-60px)] p-4"
            style={{ pointerEvents: "auto", zIndex: 10 }}
          >
            <div className="text-center space-y-4 max-w-md">
              <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mx-auto">
                <Settings className="w-8 h-8 text-red-500" />
              </div>
              <h3 className="text-2xl font-bold text-theme">Scan Failed</h3>
              <p className="text-theme-muted">{error || "Failed to scan folder"}</p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={async (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log("Retry button clicked", { sourceFolder, error });
                    // Clear error and retry - restart will reset state and we can start fresh
                    const folderToRetry = sourceFolder;
                    restart();
                    // Small delay to let state machine transition back to idle
                    await new Promise((resolve) => setTimeout(resolve, 100));
                    // Now start the session fresh with the folder we had before restart
                    if (folderToRetry) {
                      await startSession(folderToRetry);
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-theme-primary text-black font-medium hover:opacity-90 cursor-pointer transition-opacity"
                  type="button"
                  style={{ pointerEvents: "auto", position: "relative", zIndex: 1000 }}
                >
                  Retry
                </button>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log("Start Over button clicked");
                    restart();
                  }}
                  className="px-4 py-2 rounded-lg border border-theme-border text-theme hover:bg-white/5 cursor-pointer transition-colors"
                  type="button"
                  style={{ pointerEvents: "auto", position: "relative", zIndex: 1000 }}
                >
                  Start Over
                </button>
              </div>
            </div>
          </div>
        )}

        {isNoTracks && (
          <div className="flex items-center justify-center min-h-[calc(100vh-60px)] p-4">
            <div className="text-center space-y-4 max-w-md">
              <div className="w-16 h-16 rounded-full bg-theme-primary/20 flex items-center justify-center mx-auto">
                <Music className="w-8 h-8 text-theme-primary" />
              </div>
              <h3 className="text-2xl font-bold text-theme">No Tracks Found</h3>
              <p className="text-theme-muted">
                The selected folder doesn't contain any supported audio files.
              </p>
              <button
                onClick={restart}
                className="px-4 py-2 rounded-lg bg-theme-primary text-black font-medium hover:opacity-90"
              >
                Select Different Folder
              </button>
            </div>
          </div>
        )}

        {isPlaying && sourceFolder && (
          <PlayerInterface
            sourcePath={sourceFolder}
            destinationPath={destFolder || ""}
            onSessionEnd={handleSessionEnd}
            onBack={handleBack}
          />
        )}

        {isSummary && <SessionSummary stats={summaryStats} onRestart={handleRestart} />}
      </main>
    </div>
  );
}
