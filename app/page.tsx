"use client";

import { useState } from "react";
import { FolderSelector } from "@/components/folder-selector";
import { PlayerInterface } from "@/components/player-interface";
import { SessionSummary } from "@/components/session-summary";
import { SettingsModal } from "@/components/settings-modal";
import { HistoryView } from "@/components/history-view";
import { Settings, History } from "lucide-react";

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

  const handleRestart = () => {
    setAppState("setup");
    setSessionStats({ total: 0, liked: 0, disliked: 0, skipped: 0 });
  };

  return (
    <main className="min-h-screen" style={{ backgroundColor: "var(--theme-bg)" }}>
      {/* Skip to main content link for accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Top Bar Buttons */}
      <div className="fixed top-4 right-4 z-40 flex items-center gap-2">
        {/* History Button */}
        <button
          onClick={() => setHistoryOpen(true)}
          className="p-3 rounded-xl border transition-all hover:scale-105 focus:outline-none focus:ring-2"
          style={{
            backgroundColor: "rgba(255,255,255,0.05)",
            borderColor: "var(--theme-border)",
            "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
          } as React.CSSProperties}
          title="View History"
          aria-label="View track history"
        >
          <History className="w-5 h-5 text-theme-muted" />
        </button>

        {/* Settings Button */}
        <button
          onClick={() => setSettingsOpen(true)}
          className="p-3 rounded-xl border transition-all hover:scale-105 focus:outline-none focus:ring-2"
          style={{
            backgroundColor: "rgba(255,255,255,0.05)",
            borderColor: "var(--theme-border)",
            "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
          } as React.CSSProperties}
          title="Settings"
          aria-label="Open settings"
        >
          <Settings className="w-5 h-5 text-theme-muted" />
        </button>
      </div>

      {/* Modals */}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <HistoryView
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        folder={sourcePath || undefined}
      />

      <div id="main-content">
        {appState === "setup" && <FolderSelector onStart={handleStart} />}

        {appState === "playing" && (
          <PlayerInterface
            sourcePath={sourcePath}
            destinationPath={destinationPath}
            onSessionEnd={handleSessionEnd}
          />
        )}

        {appState === "summary" && (
          <SessionSummary stats={sessionStats} onRestart={handleRestart} />
        )}
      </div>
    </main>
  );
}
