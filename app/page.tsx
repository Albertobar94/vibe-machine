"use client";

import { AnimatePresence, motion } from "framer-motion";
import { History, Music, Settings } from "lucide-react";
import { lazy, Suspense, useState } from "react";

import { SessionCardHeader } from "@/components/session-card-header";
import { Card, CardContent } from "@/components/ui/card";
import { AnimatedBackground } from "@/features/player";
import { PlayerInterface } from "@/features/player/components/player-interface";
import {
  FolderSelector,
  ScanningProgress,
  type SessionMode,
  SessionSummary,
  useAppMachine,
} from "@/features/session";
import { logger } from "@/lib/logger";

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
    isScanning,
    isPlaying,
    isSummary,
    isError,
    isNoTracks,
    sourceFolder,
    destFolder,
    sessionMode,
    setSessionMode,
    tracks,
    trackIds,
    alreadyProcessed,
    sessionStats,
    error,
    selectSource,
    selectDest,
    startSession,
    quitSession,
    restart,
    trackDecided,
  } = useAppMachine();

  // UI-only state (modals)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Artwork URL for AnimatedBackground (lifted from player)
  const [artworkUrl, setArtworkUrl] = useState<string | null>(null);

  // Handler for FolderSelector - bridges to XState
  const handleStart = async (
    source: string,
    destination: string,
    shuffle: boolean,
    mode: SessionMode
  ) => {
    selectSource(source);
    if (destination) {
      selectDest(destination);
    }
    setSessionMode(mode);
    // startSession triggers scanning and transitions to playing state
    // Pass source and shuffle directly to avoid stale state issue
    await startSession(source, shuffle);
  };

  // Handler for PlayerInterface session end
  const handleSessionEnd = () => {
    // Stats are already in appMachine via trackDecided events
    // Just transition to summary
    quitSession();
  };

  // Handler for going back to setup
  const handleBack = () => {
    setArtworkUrl(null);
    restart();
  };

  // Handler for restarting session
  const handleRestart = () => {
    setArtworkUrl(null);
    restart();
  };

  // Convert SessionStats to the format expected by SessionSummary
  const summaryStats = {
    total: sessionStats.total,
    liked: sessionStats.liked,
    disliked: sessionStats.disliked,
    skipped: sessionStats.skipped,
  };

  // Determine current view state for header
  const getViewState = () => {
    if (isScanning) return "scanning";
    if (isPlaying) return "playing";
    if (isSummary) return "summary";
    return "setup";
  };

  const folderName = sourceFolder?.split("/").pop() || undefined;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-theme">
      {/* Global Animated Background */}
      <AnimatedBackground artworkUrl={artworkUrl} />

      {/* Skip to main content link for accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Fixed Header with Logo and Buttons */}
      <header className="relative z-10 flex flex-shrink-0 items-center justify-between border-b border-white/5 bg-black/80 px-4 py-3 backdrop-blur-xl">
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
            className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 ring-theme-primary transition-all hover:bg-white/5 focus:outline-none focus:ring-2"
            title="View History"
            aria-label="View track history"
          >
            <History className="h-4 w-4 text-theme-muted" />
            <span className="hidden text-sm text-theme-muted sm:inline">History</span>
          </button>

          {/* Settings Button */}
          <button
            onClick={() => setSettingsOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 ring-theme-primary transition-all hover:bg-white/5 focus:outline-none focus:ring-2"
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
      <main
        id="main-content"
        className="relative z-0 flex min-h-0 flex-1 items-center justify-center overflow-auto px-4 py-6 sm:px-6 sm:py-8"
      >
        {/* Error State - Outside card */}
        {isError && (
          <div className="pointer-events-auto z-10 flex items-center justify-center">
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
                    logger.debug("session", "Retry button clicked", { sourceFolder, error });
                    const folderToRetry = sourceFolder;
                    restart();
                    await new Promise((resolve) => setTimeout(resolve, 100));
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
                    logger.debug("session", "Start Over button clicked");
                    restart();
                  }}
                  className="pointer-events-auto relative z-[1000] cursor-pointer rounded-lg border border-white/10 px-4 py-2 transition-colors text-theme hover:bg-white/5"
                  type="button"
                >
                  Start Over
                </button>
              </div>
            </div>
          </div>
        )}

        {/* No Tracks State - Outside card */}
        {isNoTracks && (
          <div className="flex items-center justify-center">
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

        {/* Main Card - Shared across setup, scanning, playing, summary */}
        {!isError && !isNoTracks && (
          <motion.div
            layout
            className="my-auto w-full max-w-6xl"
            transition={{ duration: 0.3, ease: "easeInOut" }}
          >
            <Card className="overflow-hidden rounded-2xl border border-white/5 bg-[#0a0a0a] shadow-2xl">
              {/* Shared Session Header */}
              <SessionCardHeader
                viewState={getViewState()}
                sessionMode={sessionMode}
                trackCount={tracks.length || undefined}
                folderName={folderName}
              />

              {/* Content with transitions */}
              <CardContent className="p-0">
                <AnimatePresence mode="wait">
                  {/* Setup State */}
                  {isSetup && !isScanning && (
                    <motion.div
                      key="setup"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <FolderSelector
                        onStart={handleStart}
                        sessionMode={sessionMode}
                        onSessionModeChange={setSessionMode}
                      />
                    </motion.div>
                  )}

                  {/* Scanning State */}
                  {isScanning && (
                    <motion.div
                      key="scanning"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.05 }}
                      transition={{ duration: 0.3 }}
                    >
                      <ScanningProgress />
                    </motion.div>
                  )}

                  {/* Playing State */}
                  {isPlaying && sourceFolder && (
                    <motion.div
                      key="playing"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.3 }}
                    >
                      <PlayerInterface
                        sourcePath={sourceFolder}
                        destinationPath={destFolder || ""}
                        tracks={tracks}
                        trackIds={trackIds}
                        alreadyProcessed={alreadyProcessed}
                        onSessionEnd={handleSessionEnd}
                        onBack={handleBack}
                        onTrackDecided={trackDecided}
                        sessionStats={sessionStats}
                        onArtworkChange={setArtworkUrl}
                        sessionMode={sessionMode}
                      />
                    </motion.div>
                  )}

                  {/* Summary State */}
                  {isSummary && (
                    <motion.div
                      key="summary"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <SessionSummary stats={summaryStats} onRestart={handleRestart} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </main>
    </div>
  );
}
