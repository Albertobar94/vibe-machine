"use client";

import { motion } from "framer-motion";
import { FolderInput, Heart, Pause, Play, SkipForward, Trash2 } from "lucide-react";
import React from "react";

import type { Decision } from "../player-interface";

interface TrackControlsProps {
  onDecision: (decision: Decision) => void;
  onReplay: () => void;
  onSmartPlayToggle: () => void;
  onTogglePlayPause?: () => void;
  isPlaying?: boolean;
  hasDestination: boolean;
  hasEditFolder?: boolean;
  smartPlayActive: boolean;
}

export function TrackControls({
  onDecision,
  onTogglePlayPause,
  isPlaying = false,
  hasDestination,
  hasEditFolder = false,
}: TrackControlsProps) {
  return (
    <div className="flex items-center justify-center gap-3 py-4">
      {/* Like/Move Button */}
      <CompactButton
        icon={hasDestination ? <FolderInput className="h-4 w-4" /> : <Heart className="h-4 w-4" />}
        label={hasDestination ? "Move" : "Like"}
        onClick={() => onDecision("like")}
        variant="ghost"
        title={
          hasDestination
            ? "Move track to destination folder (A)"
            : "Keep track in current location (A)"
        }
      />

      {/* Play/Pause Button - Center, Primary */}
      {onTogglePlayPause && (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onTogglePlayPause}
          className="flex h-14 w-28 items-center justify-center gap-2 rounded-full font-semibold text-black shadow-lg transition-all bg-theme-primary-solid hover:shadow-[0_0_20px_rgba(var(--theme-primary-rgb),0.4)]"
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <>
              <Pause className="h-5 w-5" />
              <span className="text-sm uppercase tracking-wide">Pause</span>
            </>
          ) : (
            <>
              <Play className="ml-0.5 h-5 w-5" />
              <span className="text-sm uppercase tracking-wide">Play</span>
            </>
          )}
        </motion.button>
      )}

      {/* Delete Button */}
      <CompactButton
        icon={<Trash2 className="h-4 w-4" />}
        label="Delete"
        onClick={() => onDecision("dislike")}
        variant="ghost"
        title="Move track to trash (D)"
      />

      {/* Edit Button (if enabled) */}
      {hasEditFolder && (
        <CompactButton
          icon={<FolderInput className="h-4 w-4" />}
          label="Edit"
          onClick={() => onDecision("edit")}
          variant="ghost"
          title="Move track to edit folder for improvements (E)"
          data-testid="edit-button"
        />
      )}

      {/* Skip Button */}
      <CompactButton
        icon={<SkipForward className="h-4 w-4" />}
        label="Skip"
        onClick={() => onDecision("skip")}
        variant="ghost"
        title="Skip to next track (S)"
      />
    </div>
  );
}

interface CompactButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  variant: "ghost";
  title?: string;
  disabled?: boolean;
  "data-testid"?: string;
}

function CompactButton({
  icon,
  label,
  onClick,
  title,
  disabled = false,
  "data-testid": dataTestId,
}: CompactButtonProps) {
  return (
    <motion.button
      whileHover={disabled ? {} : { scale: 1.05 }}
      whileTap={disabled ? {} : { scale: 0.95 }}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      className={`flex flex-col items-center gap-1 px-4 py-2 text-white/60 transition-colors hover:text-white ${
        disabled ? "cursor-not-allowed opacity-50" : ""
      }`}
      title={title}
      aria-label={label}
      aria-disabled={disabled}
      data-testid={dataTestId}
    >
      {icon}
      <span className="text-xs font-medium">{label}</span>
    </motion.button>
  );
}
