"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Keyboard, X } from "lucide-react";
import React, { memo, useCallback, useState } from "react";

// Organized shortcuts by category
const SHORTCUT_CATEGORIES = [
  {
    title: "Track Decisions",
    shortcuts: [
      {
        key: "A",
        action: "Move/Keep track",
        isPrimary: true,
        description: "Accept and move to destination",
      },
      { key: "S", action: "Skip track", isPrimary: false, description: "Skip without action" },
      { key: "D", action: "Delete", isPrimary: false, description: "Move to trash" },
    ],
  },
  {
    title: "Playback Control",
    shortcuts: [
      { key: "Space", action: "Play/Pause", isPrimary: false, description: "Toggle playback" },
      {
        key: "←",
        action: "Seek backward",
        isPrimary: false,
        description: "Seek -5s or prev section",
      },
      {
        key: "→",
        action: "Seek forward",
        isPrimary: false,
        description: "Seek +5s or next section",
      },
      { key: "R", action: "Restart", isPrimary: false, description: "Restart from beginning" },
    ],
  },
  {
    title: "Other",
    shortcuts: [
      { key: "X", action: "Remove artwork", isPrimary: false, description: "Strip embedded art" },
      { key: "Q", action: "Quit session", isPrimary: false, description: "End current session" },
      {
        key: "?",
        action: "Toggle shortcuts",
        isPrimary: false,
        description: "Show/hide this panel",
      },
    ],
  },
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
              {/* Panel - Larger size */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
                className="pointer-events-auto relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border bg-theme border-theme"
              >
                {/* Header */}
                <header className="flex flex-shrink-0 items-center justify-between border-b p-6 border-theme">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border bg-white/[0.05] border-theme">
                      <Keyboard className="h-6 w-6 text-theme-muted" />
                    </div>
                    <div>
                      <h2 id="shortcuts-title" className="text-2xl font-bold text-theme">
                        Keyboard Shortcuts
                      </h2>
                      <p className="text-sm text-theme-muted">
                        Master the keyboard for lightning-fast workflow
                      </p>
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

                {/* Shortcuts by category */}
                <div className="flex-1 overflow-y-auto p-6">
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {SHORTCUT_CATEGORIES.map((category, catIndex) => (
                      <motion.div
                        key={category.title}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: catIndex * 0.05 }}
                        className="space-y-3"
                      >
                        <h3 className="text-sm font-semibold uppercase tracking-wider text-theme-muted">
                          {category.title}
                        </h3>
                        <div className="space-y-2">
                          {category.shortcuts.map((shortcut) => (
                            <div
                              key={shortcut.key}
                              className="flex items-center gap-3 rounded-lg bg-white/5 p-3 transition-colors hover:bg-white/10"
                            >
                              <kbd
                                className={`flex min-w-[44px] items-center justify-center rounded-lg px-3 py-2 font-mono text-sm font-bold ${
                                  shortcut.isPrimary
                                    ? "text-black shadow-lg shadow-theme-primary/30 bg-theme-primary-solid"
                                    : "bg-white/15 text-white"
                                }`}
                              >
                                {shortcut.key}
                              </kbd>
                              <div className="flex-1">
                                <p className="text-sm font-medium text-white">{shortcut.action}</p>
                                <p className="text-xs text-white/50">{shortcut.description}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Footer */}
                <footer className="flex-shrink-0 border-t p-4 border-theme">
                  <p className="text-center text-sm text-theme-muted">
                    <span className="font-medium text-theme-primary">Pro tip:</span> Keep your left
                    hand on{" "}
                    <kbd className="mx-1 rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs">
                      A
                    </kbd>
                    <kbd className="mx-1 rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs">
                      S
                    </kbd>
                    <kbd className="mx-1 rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs">
                      D
                    </kbd>
                    for maximum speed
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
