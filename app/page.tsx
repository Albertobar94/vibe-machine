"use client";

import { useState } from "react";
import { FolderSelector } from "@/components/folder-selector";
import { PlayerInterface } from "@/components/player-interface";
import { SessionSummary } from "@/components/session-summary";
import { SettingsModal } from "@/components/settings-modal";
import { HistoryView } from "@/components/history-view";
import { AnimatedBackground } from "@/components/animated-background";
import { Settings, History, Music } from "lucide-react";

export type AppState = "setup" | "playing" | "summary";

export default function Home() {
  const [appState, setAppState] = useState<AppState>("setup");
  const [sourcePath, setSourcePath] = useState<string>("");
  const [destinationPath, setDestinationPath] = useState<string>("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    total: 0,
    liked: 0,
    disliked: 0,
    skipped: 0,
  });

  const handleStart = (source: string, destination: string) => {
    setSourcePath(source);
    setDestinationPath(destination);
    setAppState("playing");
  };

  const handleSessionEnd = (stats: typeof sessionStats) => {
    setSessionStats(stats);
    setAppState("summary");
  };

  const handleBack = () => {
    setAppState("setup");
  };

  const handleRestart = () => {
    setAppState("setup");
    setSessionStats({ total: 0, liked: 0, disliked: 0, skipped: 0 });
  };

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden"
      style={{ backgroundColor: "var(--theme-bg)" }}
    >
      {/* Animated Background - Only on setup and summary screens */}
      {(appState === "setup" || appState === "summary") && <AnimatedBackground artworkUrl={null} />}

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

      {/* Modals */}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <HistoryView
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        folder={sourcePath || undefined}
      />

      {/* Main Content */}
      <main id="main-content" className="flex-1 min-h-0 overflow-hidden">
        {appState === "setup" && <FolderSelector onStart={handleStart} />}

        {appState === "playing" && (
          <PlayerInterface
            sourcePath={sourcePath}
            destinationPath={destinationPath}
            onSessionEnd={handleSessionEnd}
            onBack={handleBack}
          />
        )}

        {appState === "summary" && (
          <SessionSummary stats={sessionStats} onRestart={handleRestart} />
        )}
      </main>
    </div>
  );
}
