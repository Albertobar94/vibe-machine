"use client";

import { motion } from "framer-motion";
import { FolderInput, Heart, RotateCcw, SkipForward, Square, Trash2, Zap } from "lucide-react";
import React from "react";

import type { Decision } from "../player-interface";

interface TrackControlsProps {
  onDecision: (decision: Decision) => void;
  onReplay: () => void;
  onSmartPlayToggle: () => void;
  hasDestination: boolean;
  hasEditFolder?: boolean;
  smartPlayActive: boolean;
}

export function TrackControls({
  onDecision,
  onReplay,
  onSmartPlayToggle,
  hasDestination,
  hasEditFolder = false,
  smartPlayActive,
}: TrackControlsProps) {
  return (
    <div className="space-y-3 pt-3">
      {/* Smart Play Control */}
      <div className="space-y-3 border-b border-theme-light pb-3">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-theme-primary opacity-80" />
          <span className="text-xs font-semibold uppercase tracking-wider text-theme-primary opacity-80">
            Smart Play Controls
          </span>
        </div>
        <div className="flex items-center justify-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onSmartPlayToggle}
            className={`relative flex items-center gap-3 rounded-xl px-6 py-3 text-base font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-opacity-50 ${
              smartPlayActive
                ? "border border-white/10 bg-white/10 text-white/90"
                : "text-black bg-theme-primary-solid"
            }`}
            title={
              smartPlayActive
                ? "Stop Smart Play session"
                : "Start Smart Play - Preview track at key moments"
            }
            aria-label={smartPlayActive ? "Stop Smart Play" : "Start Smart Play preview"}
            aria-pressed={smartPlayActive}
          >
            {smartPlayActive ? (
              <>
                <Square className="h-4 w-4" />
                <span>Stop Smart Play</span>
              </>
            ) : (
              <>
                <Zap className="h-4 w-4" />
                <span>Start Smart Play</span>
              </>
            )}
          </motion.button>
          <button
            onClick={onReplay}
            disabled={!smartPlayActive}
            className="rounded-lg bg-transparent px-4 py-2 text-sm font-medium text-white/50 transition-all hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
            title={
              smartPlayActive
                ? "Restart Smart Play from first section (R)"
                : "Enable Smart Play to use Replay"
            }
            aria-label={
              smartPlayActive
                ? "Restart Smart Play from first section"
                : "Replay disabled - enable Smart Play"
            }
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
        {smartPlayActive && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center justify-center gap-2 pt-1"
          >
            <div className="flex items-center gap-2 rounded-lg px-3 py-1.5 bg-theme-primary-8">
              <kbd className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold">
                SPACE
              </kbd>
              <span className="text-xs text-white/60">to pause/resume</span>
              <span className="text-xs opacity-50">•</span>
              <kbd className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold">
                ←
              </kbd>
              <kbd className="rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold">
                →
              </kbd>
              <span className="text-xs text-white/60">to navigate sections</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Track Decision Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="mb-2 w-full text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-white/40">
            Track Actions
          </span>
        </div>
        <CompactButton
          icon={
            hasDestination ? <FolderInput className="h-5 w-5" /> : <Heart className="h-5 w-5" />
          }
          label={hasDestination ? "Move" : "Keep"}
          onClick={() => onDecision("like")}
          variant="primary"
          shortcut="A"
          title={
            hasDestination
              ? "Move track to destination folder (A)"
              : "Keep track in current location (A)"
          }
        />
        {hasEditFolder && (
          <CompactButton
            icon={<FolderInput className="h-4 w-4" />}
            label="Edit"
            onClick={() => onDecision("edit")}
            variant="muted"
            shortcut="E"
            title="Move track to edit folder for improvements (E)"
            data-testid="edit-button"
          />
        )}
        <CompactButton
          icon={<Trash2 className="h-4 w-4" />}
          label="Delete"
          onClick={() => onDecision("dislike")}
          variant="muted"
          shortcut="D"
          title="Move track to trash (D)"
        />
        <CompactButton
          icon={<SkipForward className="h-4 w-4" />}
          label="Skip"
          onClick={() => onDecision("skip")}
          variant="ghost"
          shortcut="S"
          title="Skip to next track (S)"
        />
      </div>
    </div>
  );
}

interface CompactButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  variant: "primary" | "success" | "secondary" | "danger" | "muted" | "ghost";
  shortcut?: string;
  title?: string;
  ariaLabel?: string;
  disabled?: boolean;
  "data-testid"?: string;
}

function CompactButton({
  icon,
  label,
  onClick,
  variant,
  shortcut,
  title,
  ariaLabel,
  disabled = false,
  "data-testid": dataTestId,
}: CompactButtonProps) {
  const isPrimary = variant === "primary";

  const variantClasses = {
    primary: "bg-theme-primary-solid text-black",
    success: "bg-theme-success-solid text-black",
    secondary: "bg-theme-secondary-solid text-white",
    danger: "bg-white/5 text-white/70 border border-white/10",
    muted: "bg-white/5 text-white/60 border border-white/10",
    ghost: "bg-transparent text-white/40 border border-transparent",
  };

  return (
    <motion.button
      whileHover={disabled ? {} : { scale: isPrimary ? 1.03 : 1.02 }}
      whileTap={disabled ? {} : { scale: 0.98 }}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`relative flex items-center gap-2 rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-opacity-50 ${
        isPrimary ? "px-5 py-2.5 font-semibold" : "px-4 py-2 font-medium"
      } ${disabled ? "cursor-not-allowed opacity-50" : ""} ${variantClasses[variant]}`}
      title={title}
      aria-label={ariaLabel || (shortcut ? `${label} (${shortcut})` : label)}
      aria-disabled={disabled}
      data-testid={dataTestId}
    >
      {icon}
      <span>{label}</span>
      {shortcut && (
        <kbd
          className={`ml-1 rounded px-1.5 py-0.5 font-mono text-[10px] ${
            isPrimary ? "bg-black/20 text-white/90" : "bg-white/10 text-white/50"
          }`}
          aria-hidden="true"
        >
          {shortcut}
        </kbd>
      )}
    </motion.button>
  );
}
