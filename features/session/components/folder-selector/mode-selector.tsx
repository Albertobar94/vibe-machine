"use client";

import { motion } from "framer-motion";
import { Info, Library, Sparkles } from "lucide-react";
import { useState } from "react";

import type { SessionMode } from "../../machines/appMachine";

interface ModeSelectorProps {
  mode: SessionMode;
  onModeChange: (mode: SessionMode) => void;
}

interface ModeOption {
  id: SessionMode;
  icon: typeof Library;
  title: string;
  description: string;
  tooltip: string;
}

const modes: ModeOption[] = [
  {
    id: "curate",
    icon: Library,
    title: "Curate Library",
    description: "Organize in place",
    tooltip:
      "Your tracks stay where they are. Mark them as keepers, trash, or skip. Great for spring cleaning your library.",
  },
  {
    id: "dig",
    icon: Sparkles,
    title: "Dig for Gems",
    description: "Move to destination",
    tooltip:
      "Non-destructive. Source files are never modified. Tracks you approve get copied to your destination folder.",
  },
];

export function ModeSelector({ mode, onModeChange }: ModeSelectorProps) {
  const [hoveredTooltip, setHoveredTooltip] = useState<SessionMode | null>(null);

  return (
    <div className="grid grid-cols-2 gap-3">
      {modes.map((option) => {
        const isSelected = mode === option.id;
        const Icon = option.icon;

        return (
          <div key={option.id} className="relative">
            <motion.div
              onClick={() => onModeChange(option.id)}
              className={`relative w-full cursor-pointer rounded-xl border-2 p-4 text-left transition-colors ${
                isSelected
                  ? "border-theme-primary bg-theme-primary/5 shadow-[0_0_20px_rgba(196,255,97,0.15)]"
                  : "border-white/10 bg-white/[0.03] hover:bg-white/[0.05]"
              } `}
              whileTap={{ scale: 0.98 }}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              data-testid={`mode-${option.id}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onModeChange(option.id);
                }
              }}
            >
              <div className="mb-2 flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isSelected
                      ? "text-black bg-theme-primary-solid"
                      : "border-theme-muted/30 border-2 bg-transparent text-theme-muted"
                  } `}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3
                  className={`text-sm font-bold transition-colors ${
                    isSelected ? "text-theme-primary" : "text-theme"
                  }`}
                >
                  {option.title}
                </h3>
              </div>

              <p className="pl-[52px] text-xs text-theme-muted">{option.description}</p>

              {/* Info button */}
              <button
                type="button"
                className="absolute right-3 top-3 text-theme-muted transition-colors hover:text-theme"
                onMouseEnter={() => setHoveredTooltip(option.id)}
                onMouseLeave={() => setHoveredTooltip(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  setHoveredTooltip(hoveredTooltip === option.id ? null : option.id);
                }}
                aria-label={`Info about ${option.title}`}
              >
                <Info className="h-4 w-4" />
              </button>

              {/* Tooltip */}
              {hoveredTooltip === option.id && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute right-0 top-10 z-50 w-64 rounded-lg border border-white/10 bg-[#0a0a0a] p-3 text-xs text-theme-muted shadow-xl"
                >
                  <p className="mb-1">
                    <span className="font-semibold text-theme">{option.title}:</span>
                  </p>
                  <p className="leading-relaxed">{option.tooltip}</p>
                </motion.div>
              )}
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}
