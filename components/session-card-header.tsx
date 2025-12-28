"use client";

import { Disc, Folder, Loader2, Trophy } from "lucide-react";

import type { SessionMode } from "@/features/session";

type ViewState = "setup" | "scanning" | "playing" | "summary";

interface SessionCardHeaderProps {
  viewState: ViewState;
  sessionMode?: SessionMode;
  trackCount?: number;
  folderName?: string;
}

export function SessionCardHeader({
  viewState,
  sessionMode,
  trackCount,
  folderName,
}: SessionCardHeaderProps) {
  const getStatusInfo = () => {
    switch (viewState) {
      case "setup":
        return {
          icon: <Folder className="h-5 w-5" />,
          title: "Ready to Start",
          iconBg: "bg-white/[0.05] border border-white/10 text-theme-muted",
          showPulse: true,
        };
      case "scanning":
        return {
          icon: <Loader2 className="h-5 w-5 animate-spin" />,
          title: "Initializing...",
          iconBg: "bg-theme-primary/20 text-theme-primary border border-theme-primary/30",
          showPulse: false,
        };
      case "playing":
        return {
          icon: <Disc className="h-5 w-5" />,
          title: "Session Active",
          iconBg: "bg-theme-primary-solid text-black shadow-lg shadow-theme-primary/20",
          showPulse: false,
        };
      case "summary":
        return {
          icon: <Trophy className="h-5 w-5" />,
          title: "Session Complete",
          iconBg: "bg-theme-primary-solid text-black shadow-lg shadow-theme-primary/20",
          showPulse: false,
        };
    }
  };

  const status = getStatusInfo();

  return (
    <div className="border-b border-white/5 bg-gradient-to-b from-white/[0.02] to-transparent px-6 pb-4 pt-6 lg:px-8">
      <div className="flex items-center justify-between">
        {/* Left: Session Status */}
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all ${status.iconBg}`}
          >
            {status.icon}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-theme">{status.title}</h2>
              {status.showPulse && (
                <div className="h-2 w-2 animate-pulse rounded-full bg-theme-primary" />
              )}
            </div>
            <p className="max-w-[300px] truncate font-mono text-xs text-theme-muted">
              {folderName || "Select a folder to begin"}
            </p>
          </div>
        </div>

        {/* Right: Quick Stats */}
        {viewState === "setup" && trackCount !== undefined && trackCount > 0 && (
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="mb-0.5 text-xs text-theme-muted">Tracks Ready</div>
              <div className="font-mono text-lg font-bold text-theme">
                {trackCount.toLocaleString()}
              </div>
            </div>
            <div className="h-10 w-px bg-white/10" />
            <div className="text-right">
              <div className="mb-0.5 text-xs text-theme-muted">Mode</div>
              <div className="text-sm font-semibold capitalize text-theme">
                {sessionMode || "dig"}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
