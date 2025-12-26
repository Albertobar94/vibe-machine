"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Clock, Folder, RefreshCw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { logger } from "@/lib/logger";
import {
  clearHistory,
  getHistory,
  getHistoryStats,
  type HistoryEntry,
  type HistoryStats,
} from "@/lib/tauri";

import { HistoryEntryItem } from "./history-entry-item";
import { type FilterType, HistoryFilters } from "./history-filters";
import { HistoryFooter } from "./history-footer";
import { HistoryStatsBar } from "./history-stats-bar";

interface HistoryViewProps {
  isOpen: boolean;
  onClose: () => void;
  folder?: string;
}

export function HistoryView({ isOpen, onClose, folder }: HistoryViewProps) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<FilterType>("all");
  const [confirmClear, setConfirmClear] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const [historyEntries, historyStats] = await Promise.all([
        getHistory(folder),
        getHistoryStats(folder),
      ]);
      setEntries(historyEntries);
      setStats(historyStats);
    } catch (error) {
      logger.error("history", "Failed to load history", { error });
    }
    setLoading(false);
  }, [folder]);

  useEffect(() => {
    if (isOpen) {
      // Use setTimeout to avoid synchronous setState in effect
      const timer = setTimeout(() => loadHistory(), 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen, loadHistory]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Focus management
  useEffect(() => {
    if (isOpen && closeButtonRef.current) {
      closeButtonRef.current.focus();
    }
  }, [isOpen]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleClearHistory = async () => {
    try {
      await clearHistory(folder);
      await loadHistory();
      setConfirmClear(false);
    } catch (error) {
      logger.error("history", "Failed to clear history", { error });
    }
  };

  const filteredEntries = entries.filter((entry) => {
    switch (filter) {
      case "liked":
        return (
          entry.action === "like" ||
          entry.action === "edit" ||
          entry.action.startsWith("like") ||
          entry.action.startsWith("keep")
        );
      case "disliked":
        return entry.action === "dislike";
      case "missing":
        return !entry.fileExists;
      default:
        return true;
    }
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop with blur and dim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-50 backdrop-modal"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <div
            className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-title"
          >
            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
              className="pointer-events-auto relative flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border bg-theme border-theme"
            >
              {/* Header */}
              <header className="flex flex-shrink-0 items-center justify-between border-b p-5 border-theme">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-theme-primary-15">
                    <Clock className="h-5 w-5 text-theme-primary" />
                  </div>
                  <div>
                    <h2 id="history-title" className="text-xl font-bold text-theme">
                      Track History
                    </h2>
                    {folder && (
                      <p className="max-w-[300px] truncate text-xs text-theme-muted">
                        <Folder className="mr-1 inline h-3 w-3" />
                        {folder}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  ref={closeButtonRef}
                  onClick={onClose}
                  className="rounded-lg p-2 ring-theme-primary transition-colors hover:bg-white/10 focus:outline-none focus:ring-2"
                  aria-label="Close history"
                >
                  <X className="h-5 w-5 text-theme-muted" />
                </button>
              </header>

              {/* Stats Bar */}
              {stats && <HistoryStatsBar stats={stats} onRefresh={loadHistory} />}

              {/* Filters */}
              <HistoryFilters filter={filter} onFilterChange={setFilter} />

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-4">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <RefreshCw className="h-6 w-6 animate-spin text-theme-muted" />
                  </div>
                ) : filteredEntries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Clock className="mb-4 h-12 w-12 text-theme-muted opacity-30" />
                    <p className="text-theme-muted">No tracks in history</p>
                    <p className="mt-1 text-xs text-theme-muted">
                      Tracks you process will appear here
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredEntries.map((entry, index) => (
                      <HistoryEntryItem
                        key={entry.path + entry.timestamp}
                        entry={entry}
                        index={index}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <HistoryFooter
                filteredCount={filteredEntries.length}
                totalCount={entries.length}
                confirmClear={confirmClear}
                onConfirmClearChange={setConfirmClear}
                onClear={handleClearHistory}
              />
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

// Re-export sub-components
export { HistoryEntryItem } from "./history-entry-item";
export { type FilterType, HistoryFilters } from "./history-filters";
export { HistoryFooter } from "./history-footer";
export { HistoryStatsBar } from "./history-stats-bar";
export { StatBadge } from "./stat-badge";
