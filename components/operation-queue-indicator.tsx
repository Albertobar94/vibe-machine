"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, FileText, Loader2, RotateCcw, X, XCircle } from "lucide-react";
import React from "react";

interface Operation {
  id: string;
  type: string;
  track: string;
  status: "pending" | "processing" | "completed" | "error";
  originalPath?: string;
  newPath?: string;
}

interface OperationQueueIndicatorProps {
  operations: Operation[];
  onRetry?: (operationId: string) => void;
  onDismiss?: (operationId: string) => void;
}

export function OperationQueueIndicator({
  operations,
  onRetry,
  onDismiss,
}: OperationQueueIndicatorProps) {
  const activeOps = operations.filter(
    (op) => op.status === "pending" || op.status === "processing"
  );
  const processingCount = operations.filter((op) => op.status === "processing").length;
  const errorCount = operations.filter((op) => op.status === "error").length;
  const pendingCount = operations.filter((op) => op.status === "pending").length;
  const completedCount = operations.filter((op) => op.status === "completed").length;
  const hasActiveOps = activeOps.length > 0;

  if (operations.length === 0) return null;

  const getStatusIcon = (status: Operation["status"]) => {
    switch (status) {
      case "processing":
        return <Loader2 className="h-4 w-4 animate-spin text-theme-primary" />;
      case "completed":
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <FileText className="h-4 w-4 text-gray-400" />;
    }
  };

  const getOperationLabel = (type: string) => {
    switch (type) {
      case "move_with_art":
        return "Moving (with artwork)";
      case "move_no_art":
        return "Moving (no artwork)";
      case "keep":
        return "Marking as kept";
      case "keep_no_art":
        return "Removing artwork";
      case "trash":
        return "Moving to trash";
      case "skip":
        return "Marking as skipped";
      default:
        return "Processing";
    }
  };

  const getTrackName = (trackPath: string) => {
    const parts = trackPath.split("/");
    return parts[parts.length - 1];
  };

  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      className="fixed bottom-4 right-4 z-50 max-w-md"
    >
      <div className="overflow-hidden rounded-2xl border bg-black/95 shadow-2xl backdrop-blur-xl border-theme">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3 bg-theme-primary-10 border-theme">
          <div className="flex items-center gap-2">
            {hasActiveOps ? (
              <Loader2 className="h-5 w-5 animate-spin text-theme-primary" />
            ) : (
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            )}
            <span className="font-semibold text-theme">
              {hasActiveOps ? "Processing Files" : "Files Processed"}
            </span>
          </div>
          <div className="text-xs text-theme-muted">
            {processingCount > 0 && (
              <span className="font-bold text-theme-primary">{processingCount} active</span>
            )}
            {pendingCount > 0 && <span className="ml-2">{pendingCount} queued</span>}
            {completedCount > 0 && !hasActiveOps && (
              <span className="ml-2 text-green-400">{completedCount} completed</span>
            )}
            {errorCount > 0 && <span className="ml-2 text-red-400">{errorCount} failed</span>}
          </div>
        </div>

        {/* Operations List */}
        <div className="max-h-60 overflow-y-auto">
          <AnimatePresence mode="popLayout">
            {operations.slice(0, 5).map((op) => (
              <motion.div
                key={op.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="border-b border-theme-light px-4 py-3 last:border-b-0"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">{getStatusIcon(op.status)}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-theme">
                      {getTrackName(op.track)}
                    </p>
                    <p className="text-xs text-theme-muted">{getOperationLabel(op.type)}</p>
                  </div>
                  {op.status === "error" && (
                    <div className="flex items-center gap-1">
                      {onRetry && (
                        <button
                          onClick={() => onRetry(op.id)}
                          className="rounded-md p-1.5 transition-colors hover:bg-white/10"
                          title="Retry operation"
                          aria-label="Retry operation"
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-theme-muted hover:text-theme" />
                        </button>
                      )}
                      {onDismiss && (
                        <button
                          onClick={() => onDismiss(op.id)}
                          className="rounded-md p-1.5 transition-colors hover:bg-white/10"
                          title="Dismiss error"
                          aria-label="Dismiss error"
                        >
                          <X className="h-3.5 w-3.5 text-theme-muted hover:text-theme" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {operations.length > 5 && (
            <div className="px-4 py-2 text-center text-xs text-theme-muted">
              + {operations.length - 5} more operations
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {activeOps.length > 0 && (
          <div className="h-1 bg-white/10">
            <motion.div
              className="h-full bg-theme-primary-solid"
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
        )}
      </div>
    </motion.div>
  );
}
