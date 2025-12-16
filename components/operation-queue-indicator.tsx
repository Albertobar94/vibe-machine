"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle2, XCircle, FileText } from "lucide-react";

interface Operation {
  id: string;
  type: string;
  track: string;
  status: "pending" | "processing" | "completed" | "error";
}

interface OperationQueueIndicatorProps {
  operations: Operation[];
}

export function OperationQueueIndicator({ operations }: OperationQueueIndicatorProps) {
  const activeOps = operations.filter((op) => op.status === "pending" || op.status === "processing");
  const processingCount = operations.filter((op) => op.status === "processing").length;
  const pendingCount = operations.filter((op) => op.status === "pending").length;

  if (operations.length === 0) return null;

  const getStatusIcon = (status: Operation["status"]) => {
    switch (status) {
      case "processing":
        return <Loader2 className="w-4 h-4 animate-spin" style={{ color: "var(--theme-primary)" }} />;
      case "completed":
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case "error":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <FileText className="w-4 h-4 text-gray-400" />;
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
      <div
        className="backdrop-blur-xl rounded-2xl shadow-2xl border overflow-hidden"
        style={{
          backgroundColor: "rgba(var(--theme-bg-rgb, 0, 0, 0), 0.95)",
          borderColor: "var(--theme-border)",
        }}
      >
        {/* Header */}
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{
            backgroundColor: "rgba(var(--theme-primary-rgb), 0.1)",
            borderColor: "var(--theme-border)",
          }}
        >
          <div className="flex items-center gap-2">
            <Loader2
              className="w-5 h-5 animate-spin"
              style={{ color: "var(--theme-primary)" }}
            />
            <span className="font-semibold text-theme">Processing Files</span>
          </div>
          <div className="text-xs text-theme-muted">
            {processingCount > 0 && <span className="font-bold" style={{ color: "var(--theme-primary)" }}>{processingCount} active</span>}
            {pendingCount > 0 && <span className="ml-2">{pendingCount} queued</span>}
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
                className="px-4 py-3 border-b last:border-b-0"
                style={{ borderColor: "var(--theme-border-light)" }}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">{getStatusIcon(op.status)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-theme truncate">
                      {getTrackName(op.track)}
                    </p>
                    <p className="text-xs text-theme-muted">{getOperationLabel(op.type)}</p>
                  </div>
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
          <div
            className="h-1"
            style={{ backgroundColor: "rgba(255,255,255,0.1)" }}
          >
            <motion.div
              className="h-full"
              style={{ backgroundColor: "var(--theme-primary)" }}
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

