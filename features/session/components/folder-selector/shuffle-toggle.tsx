"use client";

import { Shuffle } from "lucide-react";

import { Button } from "@/components/ui/button";

interface ShuffleToggleProps {
  enabled: boolean;
  onToggle: () => void;
}

export function ShuffleToggle({ enabled, onToggle }: ShuffleToggleProps) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-3">
        <Shuffle className={`h-5 w-5 ${enabled ? "text-theme-primary" : "text-theme-muted"}`} />
        <div>
          <p className="text-sm font-medium text-theme">Shuffle Mode</p>
          <p className="text-xs text-theme-muted">Randomize playback order</p>
        </div>
      </div>
      <Button
        onClick={onToggle}
        size="sm"
        className={`min-w-16 ${enabled ? "text-black bg-theme-primary-solid" : "bg-white/10 text-theme-muted"}`}
        aria-pressed={enabled}
        data-testid="shuffle-toggle"
      >
        {enabled ? "ON" : "OFF"}
      </Button>
    </div>
  );
}
