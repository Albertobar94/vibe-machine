"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Heart,
  Trash2,
  SkipForward,
  FileQuestion,
  Folder,
  Clock,
  AlertTriangle,
  RefreshCw,
  X,
  Check,
  Filter,
} from "lucide-react";
import {
  getHistory,
  getHistoryStats,
  clearHistory,
  type HistoryEntry,
  type HistoryStats,
} from "@/lib/tauri";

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

  const loadHistory = async () => {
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
  };

  useEffect(() => {
    if (isOpen) {
      loadHistory();
    }
  }, [isOpen, folder]);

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
      return <Heart className="w-4 h-4" />;
    }
    if (action === "dislike") {
      return <Trash2 className="w-4 h-4" />;
    }
    return <SkipForward className="w-4 h-4" />;
  };

  const getActionColor = (action: string) => {
    if (
      action === "like" ||
      action === "edit" ||
      action.startsWith("like") ||
      action.startsWith("keep")
    ) {
      return { bg: "rgba(var(--theme-success-rgb), 0.15)", color: "var(--theme-success)" };
    }
    if (action === "dislike") {
      return { bg: "rgba(var(--theme-danger-rgb), 0.15)", color: "var(--theme-danger)" };
    }
    return { bg: "rgba(255,255,255,0.1)", color: "var(--theme-text-muted)" };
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
            className="fixed inset-0 z-50"
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.75)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
            }}
            aria-hidden="true"
          />

          {/* Modal Container */}
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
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
              className="relative w-full max-w-2xl max-h-[85vh] rounded-2xl overflow-hidden flex flex-col pointer-events-auto"
              style={{
                backgroundColor: "var(--theme-bg)",
                border: "1px solid var(--theme-border)",
              }}
            >
              {/* Header */}
              <header
                className="flex items-center justify-between p-5 border-b flex-shrink-0"
                style={{ borderColor: "var(--theme-border)" }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: "rgba(var(--theme-primary-rgb), 0.15)" }}
                  >
                    <Clock className="w-5 h-5" style={{ color: "var(--theme-primary)" }} />
                  </div>
                  <div>
                    <h2 id="history-title" className="text-xl font-bold text-theme">
                      Track History
                    </h2>
                    {folder && (
                      <p className="text-xs text-theme-muted truncate max-w-[300px]">
                        <Folder className="w-3 h-3 inline mr-1" />
                        {folder}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  ref={closeButtonRef}
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors focus:outline-none focus:ring-2"
                  style={
                    {
                      "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
                    } as React.CSSProperties
                  }
                  aria-label="Close history"
                >
                  <X className="w-5 h-5 text-theme-muted" />
                </button>
              </header>

              {/* Stats Bar */}
              {stats && (
                <div
                  className="flex items-center justify-between p-4 border-b flex-shrink-0"
                  style={{ borderColor: "var(--theme-border)" }}
                >
                  <div className="flex items-center gap-3">
                    <StatBadge
                      icon={<Heart className="w-3 h-3" />}
                      value={stats.liked}
                      label="Liked"
                      variant="success"
                    />
                    <StatBadge
                      icon={<Trash2 className="w-3 h-3" />}
                      value={stats.disliked}
                      label="Trashed"
                      variant="danger"
                    />
                    <StatBadge
                      icon={<SkipForward className="w-3 h-3" />}
                      value={stats.skipped}
                      label="Skipped"
                      variant="muted"
                    />
                    {stats.filesMissing > 0 && (
                      <StatBadge
                        icon={<FileQuestion className="w-3 h-3" />}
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
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Filters */}
              <div
                className="flex items-center gap-2 p-4 border-b flex-shrink-0"
                style={{ borderColor: "var(--theme-border)" }}
                role="group"
                aria-label="Filter options"
              >
                <Filter className="w-4 h-4 text-theme-muted" />
                {(["all", "liked", "disliked", "missing"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className="px-3 py-1.5 rounded-full text-xs font-medium transition-colors focus:outline-none focus:ring-2"
                    style={
                      {
                        backgroundColor:
                          filter === f ? "var(--theme-primary)" : "rgba(255,255,255,0.05)",
                        color: filter === f ? "#000" : "var(--theme-text-muted)",
                        "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
                      } as React.CSSProperties
                    }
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
                    <RefreshCw className="w-6 h-6 animate-spin text-theme-muted" />
                  </div>
                ) : filteredEntries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Clock className="w-12 h-12 text-theme-muted mb-4 opacity-30" />
                    <p className="text-theme-muted">No tracks in history</p>
                    <p className="text-xs text-theme-muted mt-1">
                      Tracks you process will appear here
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredEntries.map((entry, index) => {
                      const actionStyle = getActionColor(entry.action);
                      return (
                        <motion.div
                          key={entry.path + entry.timestamp}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.02 }}
                          className="flex items-center gap-3 p-3 rounded-xl border"
                          style={{
                            borderColor: "var(--theme-border)",
                            backgroundColor: "rgba(255,255,255,0.02)",
                            opacity: entry.fileExists ? 1 : 0.6,
                          }}
                        >
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                            style={{ backgroundColor: actionStyle.bg, color: actionStyle.color }}
                          >
                            {getActionIcon(entry.action)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-theme truncate">{entry.filename}</p>
                            <p className="text-xs text-theme-muted truncate">{entry.folder}</p>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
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
                                      className="text-[10px] px-2 py-0.5"
                                      style={{
                                        backgroundColor: "rgba(var(--theme-primary-rgb), 0.1)",
                                        color: "var(--theme-primary)",
                                        borderColor: "rgba(var(--theme-primary-rgb), 0.3)",
                                      }}
                                    >
                                      <Check className="w-3 h-3 mr-1" />
                                      Moved
                                    </Badge>
                                  );
                                } else if (wasKept) {
                                  // Track was kept in place but no longer exists - show "Missing" badge
                                  return (
                                    <Badge
                                      variant="outline"
                                      className="text-[10px] px-2 py-0.5"
                                      style={{
                                        backgroundColor: "rgba(251, 146, 60, 0.1)",
                                        color: "#fb923c",
                                        borderColor: "rgba(251, 146, 60, 0.3)",
                                      }}
                                    >
                                      <AlertTriangle className="w-3 h-3 mr-1" />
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
              <footer
                className="p-4 border-t flex items-center justify-between flex-shrink-0"
                style={{ borderColor: "var(--theme-border)" }}
              >
                <p className="text-xs text-theme-muted">
                  {filteredEntries.length} of {entries.length} tracks
                </p>
                {confirmClear ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-theme-muted">Clear all history?</span>
                    <Button
                      size="sm"
                      onClick={handleClearHistory}
                      className="bg-red-500 hover:bg-red-600 text-white"
                    >
                      <Check className="w-4 h-4 mr-1" />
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
                    className="text-red-400 border-red-400/30 hover:bg-red-500/10"
                    disabled={entries.length === 0}
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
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
  const getStyles = () => {
    switch (variant) {
      case "success":
        return { bg: "rgba(var(--theme-success-rgb), 0.15)", color: "var(--theme-success)" };
      case "danger":
        return { bg: "rgba(var(--theme-danger-rgb), 0.15)", color: "var(--theme-danger)" };
      case "warning":
        return { bg: "rgba(251, 146, 60, 0.15)", color: "#fb923c" };
      default:
        return { bg: "rgba(255,255,255,0.05)", color: "var(--theme-text-muted)" };
    }
  };

  const styles = getStyles();

  return (
    <div
      className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium"
      style={{ backgroundColor: styles.bg, color: styles.color }}
      title={label}
    >
      {icon}
      <span>{value}</span>
    </div>
  );
}
