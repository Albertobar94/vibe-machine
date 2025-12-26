"use client";

import React from "react";

import { Badge } from "@/components/ui/badge";
import { Theme } from "@/lib/themes";

interface ThemeCardProps {
  themeOption: Theme;
  isActive: boolean;
  onClick: () => void;
}

export function ThemeCard({ themeOption, isActive, onClick }: ThemeCardProps) {
  const c = themeOption.colors;

  return (
    <button
      onClick={onClick}
      className="w-full rounded-xl border p-4 text-left focus:outline-none focus:ring-2"
      style={
        {
          borderColor: isActive ? c.primary : "var(--theme-border)",
          backgroundColor: isActive ? `rgba(${c.primaryRgb}, 0.1)` : "rgba(255,255,255,0.03)",
          "--tw-ring-color": `rgba(${c.primaryRgb}, 0.5)`,
        } as React.CSSProperties
      }
      aria-pressed={isActive}
      data-testid={`theme-card-${themeOption.id}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <span className="font-semibold text-theme">{themeOption.name}</span>
          <p className="text-xs text-theme-muted">{themeOption.description}</p>
        </div>
        {isActive && (
          <Badge
            className="text-xs font-semibold"
            style={{ backgroundColor: c.primary, color: "#000" }}
          >
            Active
          </Badge>
        )}
      </div>
      <div className="flex gap-2">
        <div
          className="h-8 w-8 rounded-lg border border-white/10"
          style={{ backgroundColor: c.primary }}
          aria-hidden="true"
        />
        <div
          className="h-8 w-8 rounded-lg border border-white/10"
          style={{ backgroundColor: c.success }}
          aria-hidden="true"
        />
        <div
          className="h-8 w-8 rounded-lg border border-white/10"
          style={{ backgroundColor: c.danger }}
          aria-hidden="true"
        />
        <div
          className="h-8 w-8 rounded-lg border border-white/10"
          style={{ backgroundColor: c.secondary }}
          aria-hidden="true"
        />
      </div>
    </button>
  );
}
