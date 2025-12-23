"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Keyboard, X } from "lucide-react";
import React, { memo, useCallback, useState } from "react";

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

  return (
    <>
      {/* Floating help button */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1 }}
        onClick={openModal}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2.5 text-white/80 transition-all hover:scale-105"
        title="Keyboard shortcuts (press ? to toggle)"
        aria-label="Show keyboard shortcuts"
        data-testid="keyboard-legend-container"
      >
        <Keyboard className="h-4 w-4" />
        <span className="hidden text-xs font-medium sm:inline">Shortcuts</span>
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
              className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4"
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
                className="pointer-events-auto relative flex h-[600px] max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border bg-theme border-theme"
              >
                {/* Header */}
                <header className="flex flex-shrink-0 items-center justify-between border-b p-5 border-theme">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-theme-primary-15">
                      <Keyboard className="h-5 w-5 text-theme-primary" />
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
                    className="rounded-lg p-2 ring-theme-primary transition-colors hover:bg-white/10 focus:outline-none focus:ring-2"
                    aria-label="Close shortcuts"
                  >
                    <X className="h-5 w-5 text-theme-muted" />
                  </button>
                </header>

                {/* Shortcuts list - Scrollable content */}
                <div className="flex-1 overflow-y-auto p-5">
                  <div className="space-y-2">
                    {SHORTCUTS.map((shortcut) => (
                      <motion.div
                        key={shortcut.key}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between rounded-lg bg-white/5 px-4 py-3"
                      >
                        <span className="text-sm text-white/80">{shortcut.action}</span>
                        <kbd
                          className={`rounded-md px-3 py-1.5 font-mono text-sm font-semibold ${
                            shortcut.isPrimary
                              ? "text-black bg-theme-primary-solid"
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
                <footer className="flex-shrink-0 border-t p-5 border-theme">
                  <p className="text-center text-xs text-theme-muted">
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
