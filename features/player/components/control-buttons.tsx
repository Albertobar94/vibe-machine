"use client";

import { motion } from "framer-motion";
import { FolderInput, Heart, LogOut, RotateCcw, SkipForward, Trash2 } from "lucide-react";
import React, { memo, useCallback } from "react";

import { ActionButton } from "@/components/ui/action-button";

import { Decision } from "./player-interface";

interface ControlButtonsProps {
  onDecision: (decision: Decision) => void;
  onReplay: () => void;
  hasDestination: boolean;
}

export const ControlButtons = memo(function ControlButtons({
  onDecision,
  onReplay,
  hasDestination,
}: ControlButtonsProps) {
  const handleLike = useCallback(() => onDecision("like"), [onDecision]);
  const handleDislike = useCallback(() => onDecision("dislike"), [onDecision]);
  const handleSkip = useCallback(() => onDecision("skip"), [onDecision]);
  const handleQuit = useCallback(() => onDecision("quit"), [onDecision]);

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="fixed bottom-0 left-0 right-0 z-50"
      role="toolbar"
      aria-label="Track actions"
    >
      {/* Gradient fade */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t-theme" />

      <div className="relative px-4 pb-6 pt-14 sm:px-6 sm:pb-8 sm:pt-20">
        <div className="mx-auto max-w-4xl">
          {/* Primary Actions */}
          <div className="mb-4 flex items-center justify-center gap-2 sm:gap-4">
            <ActionButton
              icon={
                hasDestination ? <FolderInput className="h-6 w-6" /> : <Heart className="h-6 w-6" />
              }
              label={hasDestination ? "Move" : "Keep"}
              shortcut="A"
              onClick={handleLike}
              variant="primary"
              size="xl"
              featured
              data-testid="like-button"
            />

            {/* Divider */}
            <div
              className="mx-1 hidden h-12 w-px bg-white/15 sm:mx-3 sm:block"
              aria-hidden="true"
            />

            <ActionButton
              icon={<Trash2 className="h-6 w-6" />}
              label="Delete"
              shortcut="D"
              onClick={handleDislike}
              variant="danger"
              size="lg"
              data-testid="dislike-button"
            />

            <ActionButton
              icon={<SkipForward className="h-5 w-5" />}
              label="Skip"
              shortcut="S"
              onClick={handleSkip}
              variant="ghost"
              size="md"
              data-testid="skip-button"
            />
          </div>

          {/* Secondary Actions */}
          <div className="flex items-center justify-center gap-4">
            <SecondaryButton
              icon={<RotateCcw className="h-4 w-4" />}
              label="Replay"
              shortcut="R"
              onClick={onReplay}
            />
            <SecondaryButton
              icon={<LogOut className="h-4 w-4" />}
              label="End Session"
              shortcut="Q"
              onClick={handleQuit}
              data-testid="quit-button"
            />
          </div>

          <p className="mt-4 hidden text-center text-xs text-theme-muted sm:block">
            Pro tip: Use keyboard shortcuts for faster workflow
          </p>
        </div>
      </div>
    </motion.div>
  );
});

interface SecondaryButtonProps {
  icon: React.ReactNode;
  label: string;
  shortcut: string;
  onClick: () => void;
  "data-testid"?: string;
}

const SecondaryButton = memo(function SecondaryButton({
  icon,
  label,
  shortcut,
  onClick,
  "data-testid": dataTestId,
}: SecondaryButtonProps) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 rounded-xl bg-white/5 px-4 py-2.5 text-sm text-theme-muted ring-theme-primary transition-all hover:bg-white/10 focus:outline-none focus:ring-2"
      aria-label={`${label} (${shortcut})`}
      data-testid={dataTestId}
    >
      {icon}
      <span className="font-medium">{label}</span>
      <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]" aria-hidden="true">
        {shortcut}
      </kbd>
    </button>
  );
});
