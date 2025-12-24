"use client";

import { History, Music, Settings } from "lucide-react";
import { lazy, Suspense, useState } from "react";

import { ScanningProgress } from "@/components/scanning-progress";
import { KeyboardHint, WelcomeModal } from "@/features/onboarding";
import { AnimatedBackground, PlayerInterface } from "@/features/player";
import { FolderSelector, SessionSummary, useAppMachine } from "@/features/session";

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
    updateSessionStats,
  } = useAppMachine();

  // UI-only state (modals)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Handler for FolderSelector - bridges to XState
  const handleStart = async (source: string, destination: string, shuffle: boolean) => {
    selectSource(source);
    if (destination) {
      selectDest(destination);
    }
    // startSession triggers scanning and transitions to playing state
    // Pass source and shuffle directly to avoid stale state issue
    await startSession(source, shuffle);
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
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-theme">
      {/* Animated Background - Only on setup and summary screens */}
      {(isSetup || isSummary) && <AnimatedBackground artworkUrl={null} />}

      {/* Skip to main content link for accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Fixed Header with Logo and Buttons */}
      <header className="flex flex-shrink-0 items-center justify-between border-b px-4 py-3 bg-theme border-theme">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-theme-primary-solid">
            <Music className="h-4 w-4 text-black" />
          </div>
          <span className="hidden text-sm font-bold tracking-wide text-theme-primary sm:block">
            VIBE MACHINE
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* History Button */}
          <button
            onClick={() => setHistoryOpen(true)}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 ring-theme-primary transition-all border-theme hover:bg-white/5 focus:outline-none focus:ring-2"
            title="View History"
            aria-label="View track history"
          >
            <History className="h-4 w-4 text-theme-muted" />
            <span className="hidden text-sm text-theme-muted sm:inline">History</span>
          </button>

          {/* Settings Button */}
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex items-center gap-2 rounded-lg border px-3 py-2 ring-theme-primary transition-all border-theme hover:bg-white/5 focus:outline-none focus:ring-2"
            title="Settings"
            aria-label="Open settings"
          >
            <Settings className="h-4 w-4 text-theme-muted" />
            <span className="hidden text-sm text-theme-muted sm:inline">Settings</span>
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
      <main id="main-content" className="min-h-0 flex-1 overflow-hidden">
        {isSetup && !isError && !isNoTracks && !isScanning && (
          <FolderSelector onStart={handleStart} />
        )}

        {isScanning && <ScanningProgress folderPath={sourceFolder || undefined} />}

        {isError && (
          <div className="pointer-events-auto z-10 flex min-h-[calc(100vh-60px)] items-center justify-center p-4">
            <div className="max-w-md space-y-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20">
                <Settings className="h-8 w-8 text-red-500" />
              </div>
              <h3 className="text-2xl font-bold text-theme">Scan Failed</h3>
              <p className="text-theme-muted">{error || "Failed to scan folder"}</p>
              <div className="flex justify-center gap-3">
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
                  className="pointer-events-auto relative z-[1000] cursor-pointer rounded-lg px-4 py-2 font-medium text-black transition-opacity bg-theme-primary-solid hover:opacity-90"
                  type="button"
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
                  className="pointer-events-auto relative z-[1000] cursor-pointer rounded-lg border px-4 py-2 transition-colors text-theme border-theme hover:bg-white/5"
                  type="button"
                >
                  Start Over
                </button>
              </div>
            </div>
          </div>
        )}

        {isNoTracks && (
          <div className="flex min-h-[calc(100vh-60px)] items-center justify-center p-4">
            <div className="max-w-md space-y-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-theme-primary-20">
                <Music className="h-8 w-8 text-theme-primary" />
              </div>
              <h3 className="text-2xl font-bold text-theme">No Tracks Found</h3>
              <p className="text-theme-muted">
                The selected folder doesn't contain any supported audio files.
              </p>
              <button
                onClick={restart}
                className="rounded-lg px-4 py-2 font-medium text-black bg-theme-primary-solid hover:opacity-90"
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

      {/* Onboarding */}
      <WelcomeModal />
      {isPlaying && <KeyboardHint />}
    </div>
  );
}
