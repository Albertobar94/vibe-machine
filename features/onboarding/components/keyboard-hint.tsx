"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Keyboard } from "lucide-react";
import { useOnboardingMachine } from "../hooks/useOnboardingMachine";

export function KeyboardHint() {
  const { shouldShowKeyboardHint, dismissHint } = useOnboardingMachine();
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (shouldShowKeyboardHint) {
      // Show after a delay when user is reviewing tracks
      const timer = setTimeout(() => setIsVisible(true), 5000);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
    }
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
        <div className="bg-theme-card border border-theme rounded-lg p-4 max-w-xs shadow-lg">
          <button
            onClick={() => dismissHint("keyboard")}
            className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-3 h-3" />
          </button>
          <div className="flex items-start gap-3">
            <Keyboard className="w-5 h-5 text-theme-primary flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-theme mb-2">Pro Tip: Use Keyboard</p>
              <div className="space-y-1 text-xs text-theme-muted">
                <div className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">A</kbd>
                  <span>Keep/Move</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">D</kbd>
                  <span>Delete</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">S</kbd>
                  <span>Skip</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">Space</kbd>
                  <span>Play/Pause</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">←</kbd>
                  <span>Seek backward</span>
                </div>
                <div className="flex items-center gap-2">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/10 font-mono">→</kbd>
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
