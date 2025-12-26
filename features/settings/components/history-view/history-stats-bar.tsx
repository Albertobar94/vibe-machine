"use client";

import { FileQuestion, Heart, RefreshCw, SkipForward, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { HistoryStats } from "@/lib/tauri";

import { StatBadge } from "./stat-badge";

interface HistoryStatsBarProps {
  stats: HistoryStats;
  onRefresh: () => void;
}

export function HistoryStatsBar({ stats, onRefresh }: HistoryStatsBarProps) {
  return (
    <div className="flex flex-shrink-0 items-center justify-between border-b p-4 border-theme">
      <div className="flex items-center gap-3">
        <StatBadge
          icon={<Heart className="h-3 w-3" />}
          value={stats.liked}
          label="Liked"
          variant="success"
        />
        <StatBadge
          icon={<Trash2 className="h-3 w-3" />}
          value={stats.disliked}
          label="Trashed"
          variant="danger"
        />
        <StatBadge
          icon={<SkipForward className="h-3 w-3" />}
          value={stats.skipped}
          label="Skipped"
          variant="muted"
        />
        {stats.filesMissing > 0 && (
          <StatBadge
            icon={<FileQuestion className="h-3 w-3" />}
            value={stats.filesMissing}
            label="Missing"
            variant="warning"
          />
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={onRefresh}
          className="text-theme-muted"
          aria-label="Refresh history"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
