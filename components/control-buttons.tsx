"use client";

import {
  Heart,
  Trash2,
  SkipForward,
  RotateCcw,
  LogOut,
  Check,
  ImageOff,
  Sparkles,
} from "lucide-react";
import { motion } from "framer-motion";
import { Decision } from "./player-interface";
import { useKeyboardShortcuts } from "@/lib/keyboard";

interface ControlButtonsProps {
  onDecision: (decision: Decision) => void;
  onReplay: () => void;
  hasDestination: boolean;
  hasArtwork: boolean;
}

export function ControlButtons({
  onDecision,
  onReplay,
  hasDestination,
  hasArtwork,
}: ControlButtonsProps) {
  useKeyboardShortcuts(onDecision, onReplay, hasDestination, hasArtwork);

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
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "linear-gradient(to top, var(--theme-bg) 60%, transparent)",
        }}
      />

      <div className="relative px-4 sm:px-6 pb-6 sm:pb-8 pt-14 sm:pt-20">
        <div className="max-w-4xl mx-auto">
          {/* Primary Actions */}
          <div className="flex items-center justify-center gap-2 sm:gap-4 mb-4">
            <ActionButton
              icon={<Heart className="w-6 h-6" />}
              label="Keep"
              shortcut="K"
              onClick={() => onDecision("keep_in_place")}
              variant="success"
              size="lg"
            />

            {hasDestination && (
              <ActionButton
                icon={<Sparkles className="w-6 h-6" />}
                label={hasArtwork ? "Move+Art" : "Move"}
                shortcut="A"
                onClick={() => onDecision("like_with_artwork")}
                variant="primary"
                size="xl"
                featured
              />
            )}

            {hasDestination && (
              <ActionButton
                icon={<Check className="w-6 h-6" />}
                label="Move"
                shortcut="L"
                onClick={() => onDecision("like_without_artwork")}
                variant="secondary"
                size="lg"
              />
            )}

            {hasArtwork && (
              <ActionButton
                icon={<ImageOff className="w-5 h-5" />}
                label="Strip Art"
                shortcut="X"
                onClick={() => onDecision("keep_in_place_no_art")}
                variant="muted"
              />
            )}

            {/* Divider */}
            <div
              className="w-px h-12 mx-1 sm:mx-3 hidden sm:block"
              style={{ backgroundColor: "rgba(255,255,255,0.15)" }}
              aria-hidden="true"
            />

            <ActionButton
              icon={<Trash2 className="w-6 h-6" />}
              label="Trash"
              shortcut="D"
              onClick={() => onDecision("dislike")}
              variant="danger"
              size="lg"
            />

            <ActionButton
              icon={<SkipForward className="w-5 h-5" />}
              label="Skip"
              shortcut="S"
              onClick={() => onDecision("skip")}
              variant="ghost"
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
              onClick={() => onDecision("quit")}
            />
          </div>

          <p className="text-center text-xs mt-4 text-theme-muted hidden sm:block">
            Pro tip: Use keyboard shortcuts for faster workflow
          </p>
        </div>
      </div>
    </motion.div>
  );
}

interface ActionButtonProps {
  icon: React.ReactNode;
  label: string;
  shortcut: string;
  onClick: () => void;
  variant: "primary" | "success" | "secondary" | "danger" | "muted" | "ghost";
  size?: "sm" | "md" | "lg" | "xl";
  disabled?: boolean;
  featured?: boolean;
}

function ActionButton({
  icon,
  label,
  shortcut,
  onClick,
  variant,
  size = "md",
  disabled = false,
  featured = false,
}: ActionButtonProps) {
  const sizeStyles = {
    sm: "h-14 w-16 text-[10px]",
    md: "h-16 w-20 text-xs",
    lg: "h-18 w-24 sm:h-20 sm:w-28 text-xs sm:text-sm",
    xl: "h-20 w-28 sm:h-24 sm:w-32 text-sm",
  };

  const getVariantStyles = () => {
    switch (variant) {
      case "primary":
        return {
          background: "var(--theme-primary)",
          color: "#000",
          boxShadow: featured
            ? `0 10px 30px rgba(var(--theme-primary-rgb), 0.5), 0 0 40px rgba(var(--theme-primary-rgb), 0.3)`
            : `0 8px 20px rgba(var(--theme-primary-rgb), 0.4)`,
        };
      case "success":
        return {
          background: "var(--theme-success)",
          color: "#000",
          boxShadow: `0 8px 20px rgba(var(--theme-success-rgb), 0.4)`,
        };
      case "secondary":
        return {
          background: "var(--theme-secondary)",
          color: "#fff",
          boxShadow: `0 8px 20px rgba(var(--theme-secondary-rgb), 0.3)`,
        };
      case "danger":
        return {
          background: "var(--theme-danger)",
          color: "#fff",
          boxShadow: `0 8px 20px rgba(var(--theme-danger-rgb), 0.4)`,
        };
      case "muted":
        return {
          background: "rgba(255,255,255,0.1)",
          color: "rgba(255,255,255,0.8)",
          border: "1px solid rgba(255,255,255,0.15)",
        };
      case "ghost":
        return {
          background: "rgba(255,255,255,0.05)",
          color: "rgba(255,255,255,0.6)",
          border: "1px solid rgba(255,255,255,0.08)",
        };
    }
  };

  return (
    <motion.button
      whileHover={{ scale: 1.08, y: -2 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      disabled={disabled}
      className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
        sizeStyles[size]
      } ${featured ? "ring-2 ring-white/20" : ""}`}
      style={getVariantStyles()}
      aria-label={`${label} (${shortcut})`}
    >
      {icon}
      <span className="font-semibold">{label}</span>
      <kbd
        className="absolute -top-2 -right-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold"
        style={{
          backgroundColor: "rgba(0,0,0,0.8)",
          color: "rgba(255,255,255,0.8)",
        }}
        aria-hidden="true"
      >
        {shortcut}
      </kbd>

      {/* Featured glow effect */}
      {featured && (
        <motion.div
          className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{
            background: `radial-gradient(circle at center, rgba(var(--theme-primary-rgb), 0.3), transparent)`,
          }}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      )}
    </motion.button>
  );
}

interface SecondaryButtonProps {
  icon: React.ReactNode;
  label: string;
  shortcut: string;
  onClick: () => void;
}

function SecondaryButton({ icon, label, shortcut, onClick }: SecondaryButtonProps) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm transition-all hover:bg-white/10 focus:outline-none focus:ring-2"
      style={
        {
          backgroundColor: "rgba(255,255,255,0.05)",
          color: "var(--theme-text-muted)",
          "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
        } as React.CSSProperties
      }
      aria-label={`${label} (${shortcut})`}
    >
      {icon}
      <span className="font-medium">{label}</span>
      <kbd
        className="px-1.5 py-0.5 rounded text-[10px] font-mono"
        style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
        aria-hidden="true"
      >
        {shortcut}
      </kbd>
    </button>
  );
}
