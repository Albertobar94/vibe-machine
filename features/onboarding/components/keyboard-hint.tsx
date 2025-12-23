"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Keyboard, X } from "lucide-react";
import { useEffect, useState } from "react";

import { useOnboardingMachine } from "../hooks/useOnboardingMachine";

export function KeyboardHint() {
  const { shouldShowKeyboardHint, dismissHint } = useOnboardingMachine();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (shouldShowKeyboardHint) {
      // Show after a delay when user is reviewing tracks
      const timer = setTimeout(() => setIsVisible(true), 5000);
      return () => clearTimeout(timer);
    }

    // Hide when shouldShowKeyboardHint becomes false
    const timer = setTimeout(() => setIsVisible(false), 0);
    return () => clearTimeout(timer);
  }, [shouldShowKeyboardHint]);

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        className="fixed bottom-24 right-4 z-50"
      >
        <div className="max-w-xs rounded-lg border bg-theme-card p-4 shadow-lg border-theme">
          <button
            onClick={() => dismissHint("keyboard")}
            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
            aria-label="Dismiss"
          >
            <X className="h-3 w-3" />
          </button>
          <div className="flex items-start gap-3">
            <Keyboard className="mt-0.5 h-5 w-5 flex-shrink-0 text-theme-primary" />
            <div>
              <p className="mb-2 text-sm font-semibold text-theme">Pro Tip: Use Keyboard</p>
              <div className="space-y-1 text-xs text-theme-muted">
                <div className="flex items-center gap-2">
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">A</kbd>
                  <span>Keep/Move</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">D</kbd>
                  <span>Delete</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">S</kbd>
                  <span>Skip</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">Space</kbd>
                  <span>Play/Pause</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">←</kbd>
                  <span>Seek backward</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono">→</kbd>
                  <span>Seek forward</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
