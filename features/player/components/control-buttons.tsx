"use client";

import { memo, useCallback } from "react";
import { Heart, Trash2, SkipForward, RotateCcw, LogOut, FolderInput } from "lucide-react";
import { motion } from "framer-motion";
import { ActionButton } from "@/components/ui/action-button";
import { Decision } from "./player-interface";

interface ControlButtonsProps {
  onDecision: (decision: Decision) => void;
  onReplay: () => void;
  hasDestination: boolean;
}

export const ControlButtons = memo(function ControlButtons({ onDecision, onReplay, hasDestination }: ControlButtonsProps) {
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
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t-theme" />

      <div className="relative px-4 sm:px-6 pb-6 sm:pb-8 pt-14 sm:pt-20">
        <div className="max-w-4xl mx-auto">
          {/* Primary Actions */}
          <div className="flex items-center justify-center gap-2 sm:gap-4 mb-4">
            <ActionButton
              icon={
                hasDestination ? <FolderInput className="w-6 h-6" /> : <Heart className="w-6 h-6" />
              }
              label={hasDestination ? "Move" : "Keep"}
              shortcut="A"
              onClick={handleLike}
              variant="primary"
              size="xl"
              featured
            />

            {/* Divider */}
            <div
              className="w-px h-12 mx-1 sm:mx-3 hidden sm:block bg-white/15"
              aria-hidden="true"
            />

            <ActionButton
              icon={<Trash2 className="w-6 h-6" />}
              label="Delete"
              shortcut="D"
              onClick={handleDislike}
              variant="danger"
              size="lg"
            />

            <ActionButton
              icon={<SkipForward className="w-5 h-5" />}
              label="Skip"
              shortcut="S"
              onClick={handleSkip}
              variant="ghost"
              size="md"
            />
          </div>

          {/* Secondary Actions */}
          <div className="flex items-center justify-center gap-4">
            <SecondaryButton
              icon={<RotateCcw className="w-4 h-4" />}
              label="Replay"
              shortcut="R"
              onClick={onReplay}
            />
            <SecondaryButton
              icon={<LogOut className="w-4 h-4" />}
              label="End Session"
              shortcut="Q"
              onClick={handleQuit}
            />
          </div>

          <p className="text-center text-xs mt-4 text-theme-muted hidden sm:block">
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
}

const SecondaryButton = memo(function SecondaryButton({ icon, label, shortcut, onClick }: SecondaryButtonProps) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm transition-all bg-white/5 text-theme-muted hover:bg-white/10 focus:outline-none focus:ring-2 ring-theme-primary"
      aria-label={`${label} (${shortcut})`}
    >
      {icon}
      <span className="font-medium">{label}</span>
      <kbd
        className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/10"
        aria-hidden="true"
      >
        {shortcut}
      </kbd>
    </button>
  );
});
