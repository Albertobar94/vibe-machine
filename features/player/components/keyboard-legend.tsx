"use client";

import { useState, memo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Keyboard, X } from "lucide-react";

const SHORTCUTS = [
  { key: "A", action: "Move/Keep track", isPrimary: true },
  { key: "E", action: "Move to Edit folder (if enabled)", isPrimary: false },
  { key: "S", action: "Skip", isPrimary: false },
  { key: "D", action: "Delete (trash)", isPrimary: false },
  { key: "Space", action: "Pause/Resume playback (Smart Play continues)", isPrimary: false },
  {
    key: "←/→",
    action: "Smart Play: Previous/Next section • Normal: Seek ±5s",
    isPrimary: false,
  },
  {
    key: "R",
    action: "Restart Smart Play from first section",
    isPrimary: false,
  },
  { key: "Q", action: "Quit session", isPrimary: false },
] as const;

export const KeyboardLegend = memo(function KeyboardLegend() {
  const [isOpen, setIsOpen] = useState(false);

  const openModal = useCallback(() => setIsOpen(true), []);
  const closeModal = useCallback(() => setIsOpen(false), []);

  const shortcuts = SHORTCUTS;

  return (
    <>
      {/* Floating help button */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1 }}
        onClick={openModal}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full transition-all hover:scale-105 bg-white/10 text-white/80 border border-white/10"
        title="Keyboard shortcuts (press ? to toggle)"
        aria-label="Show keyboard shortcuts"
      >
        <Keyboard className="w-4 h-4" />
        <span className="text-xs font-medium hidden sm:inline">Shortcuts</span>
      </motion.button>

      {/* Modal */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop with blur and dim */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={closeModal}
              className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xl"
              aria-hidden="true"
            />

            {/* Modal Container */}
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
              role="dialog"
              aria-modal="true"
              aria-labelledby="shortcuts-title"
            >
              {/* Panel */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
                className="relative w-full max-w-md h-[600px] max-h-[85vh] rounded-2xl overflow-hidden flex flex-col pointer-events-auto bg-theme border border-theme"
              >
                {/* Header */}
                <header className="flex items-center justify-between p-5 border-b border-theme flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-theme-primary-15">
                      <Keyboard className="w-5 h-5 text-theme-primary" />
                    </div>
                    <div>
                      <h2 id="shortcuts-title" className="text-xl font-bold text-theme">
                        Keyboard Shortcuts
                      </h2>
                      <p className="text-xs text-theme-muted">Work faster with hotkeys</p>
                    </div>
                  </div>
                  <button
                    onClick={closeModal}
                    className="p-2 rounded-lg hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 ring-theme-primary"
                    aria-label="Close shortcuts"
                  >
                    <X className="w-5 h-5 text-theme-muted" />
                  </button>
                </header>

                {/* Shortcuts list - Scrollable content */}
                <div className="flex-1 overflow-y-auto p-5">
                  <div className="space-y-2">
                    {shortcuts.map((shortcut) => (
                      <motion.div
                        key={shortcut.key}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between px-4 py-3 rounded-lg bg-white/5"
                      >
                        <span className="text-sm text-white/80">
                          {shortcut.action}
                        </span>
                        <kbd
                          className={`px-3 py-1.5 rounded-md text-sm font-mono font-semibold ${
                            shortcut.isPrimary
                              ? "bg-theme-primary-solid text-black"
                              : "bg-white/10 text-white/70"
                          }`}
                        >
                          {shortcut.key}
                        </kbd>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Footer */}
                <footer className="p-5 border-t border-theme flex-shrink-0">
                  <p className="text-xs text-theme-muted text-center">
                    Pro tip: Keep your hands on the keyboard for maximum speed
                  </p>
                </footer>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </>
  );
});
