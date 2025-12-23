"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Clock,
  FileQuestion,
  Filter,
  Folder,
  Heart,
  RefreshCw,
  SkipForward,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  clearHistory,
  getHistory,
  getHistoryStats,
  type HistoryEntry,
  type HistoryStats,
} from "@/lib/tauri";
import { cn } from "@/lib/utils";

interface HistoryViewProps {
  isOpen: boolean;
  onClose: () => void;
  folder?: string;
}

export function HistoryView({ isOpen, onClose, folder }: HistoryViewProps) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"all" | "liked" | "disliked" | "missing">("all");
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
      console.error("Failed to load history:", error);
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
      console.error("Failed to clear history:", error);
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

  const getActionIcon = (action: string) => {
    if (action.startsWith("like") || action.startsWith("keep")) {
      return <Heart className="h-4 w-4" />;
    }
    if (action === "dislike") {
      return <Trash2 className="h-4 w-4" />;
    }
    return <SkipForward className="h-4 w-4" />;
  };

  const getActionColorClasses = (action: string) => {
    if (
      action === "like" ||
      action === "edit" ||
      action.startsWith("like") ||
      action.startsWith("keep")
    ) {
      return "bg-theme-success/15 text-theme-success";
    }
    if (action === "dislike") {
      return "bg-theme-danger/15 text-theme-danger";
    }
    return "bg-white/10 text-theme-muted";
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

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
              {stats && (
                <div className="flex flex-shrink-0 items-center justify-between border-b p-4 border-theme">
                  <div className="flex items-center gap-3">
                    <StatBadge
                      icon={<Heart className="h-3 w-3" />}
                      value={stats.liked}
                      label="Liked"
                      variant="success"
                    />
                    <StatBadge
                      icon={<Trash2 className="h-3 w-3" />}
                      value={stats.disliked}
                      label="Trashed"
                      variant="danger"
                    />
                    <StatBadge
                      icon={<SkipForward className="h-3 w-3" />}
                      value={stats.skipped}
                      label="Skipped"
                      variant="muted"
                    />
                    {stats.filesMissing > 0 && (
                      <StatBadge
                        icon={<FileQuestion className="h-3 w-3" />}
                        value={stats.filesMissing}
                        label="Missing"
                        variant="warning"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={loadHistory}
                      className="text-theme-muted"
                      aria-label="Refresh history"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Filters */}
              <div
                className="flex flex-shrink-0 items-center gap-2 border-b p-4 border-theme"
                role="group"
                aria-label="Filter options"
              >
                <Filter className="h-4 w-4 text-theme-muted" />
                {(["all", "liked", "disliked", "missing"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-medium ring-theme-primary transition-colors focus:outline-none focus:ring-2",
                      filter === f
                        ? "text-black bg-theme-primary-solid"
                        : "bg-white/5 text-theme-muted"
                    )}
                    aria-pressed={filter === f}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>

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
                    {filteredEntries.map((entry, index) => {
                      return (
                        <motion.div
                          key={entry.path + entry.timestamp}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.02 }}
                          className={cn(
                            "flex items-center gap-3 rounded-xl border bg-white/[0.02] p-3 border-theme",
                            !entry.fileExists && "opacity-60"
                          )}
                        >
                          <div
                            className={cn(
                              "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg",
                              getActionColorClasses(entry.action)
                            )}
                          >
                            {getActionIcon(entry.action)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-theme">{entry.filename}</p>
                            <p className="truncate text-xs text-theme-muted">{entry.folder}</p>
                          </div>
                          <div className="flex flex-shrink-0 items-center gap-2">
                            {!entry.fileExists &&
                              entry.action !== "dislike" &&
                              (() => {
                                // Determine if track was moved (like/edit) or kept in place
                                const wasMoved =
                                  entry.action === "like" ||
                                  entry.action === "edit" ||
                                  entry.action === "like_with_artwork" ||
                                  entry.action === "like_without_artwork";

                                const wasKept =
                                  entry.action === "keep_in_place" ||
                                  entry.action === "keep_in_place_no_art";

                                if (wasMoved) {
                                  // Track was moved to another folder - show "Moved" badge
                                  return (
                                    <Badge
                                      variant="outline"
                                      className="border-theme-primary/30 px-2 py-0.5 text-[10px] text-theme-primary bg-theme-primary-10"
                                    >
                                      <Check className="mr-1 h-3 w-3" />
                                      Moved
                                    </Badge>
                                  );
                                } else if (wasKept) {
                                  // Track was kept in place but no longer exists - show "Missing" badge
                                  return (
                                    <Badge
                                      variant="outline"
                                      className="border-orange-400/30 bg-orange-400/10 px-2 py-0.5 text-[10px] text-orange-400"
                                    >
                                      <AlertTriangle className="mr-1 h-3 w-3" />
                                      Missing
                                    </Badge>
                                  );
                                }
                                return null;
                              })()}
                            <span className="text-[10px] text-theme-muted">
                              {formatDate(entry.timestamp)}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer */}
              <footer className="flex flex-shrink-0 items-center justify-between border-t p-4 border-theme">
                <p className="text-xs text-theme-muted">
                  {filteredEntries.length} of {entries.length} tracks
                </p>
                {confirmClear ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-theme-muted">Clear all history?</span>
                    <Button
                      size="sm"
                      onClick={handleClearHistory}
                      className="bg-red-500 text-white hover:bg-red-600"
                    >
                      <Check className="mr-1 h-4 w-4" />
                      Confirm
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmClear(false)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmClear(true)}
                    className="border-red-400/30 text-red-400 hover:bg-red-500/10"
                    disabled={entries.length === 0}
                  >
                    <Trash2 className="mr-1 h-4 w-4" />
                    Clear History
                  </Button>
                )}
              </footer>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

function StatBadge({
  icon,
  value,
  label,
  variant,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
  variant: "success" | "danger" | "muted" | "warning";
}) {
  const getVariantClasses = () => {
    switch (variant) {
      case "success":
        return "bg-theme-success/15 text-theme-success";
      case "danger":
        return "bg-theme-danger/15 text-theme-danger";
      case "warning":
        return "bg-orange-400/15 text-orange-400";
      default:
        return "bg-white/5 text-theme-muted";
    }
  };

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium",
        getVariantClasses()
      )}
      title={label}
    >
      {icon}
      <span>{value}</span>
    </div>
  );
}
