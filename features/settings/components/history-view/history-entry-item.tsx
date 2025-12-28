"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Check, Heart, SkipForward, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { HistoryEntry } from "@/lib/tauri";
import { cn } from "@/lib/utils";

interface HistoryEntryItemProps {
  entry: HistoryEntry;
  index: number;
}

function getActionIcon(action: string) {
  if (action.startsWith("like") || action.startsWith("keep")) {
    return <Heart className="h-4 w-4" />;
  }
  if (action === "dislike") {
    return <Trash2 className="h-4 w-4" />;
  }
  return <SkipForward className="h-4 w-4" />;
}

function getActionColorClasses(action: string) {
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
}

function formatDate(timestamp: number) {
  return new Date(timestamp * 1000).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function HistoryEntryItem({ entry, index }: HistoryEntryItemProps) {
  const renderMissingBadge = () => {
    if (entry.fileExists || entry.action === "dislike") return null;

    // Determine if track was moved (like/edit) or kept in place
    const wasMoved =
      entry.action === "like" ||
      entry.action === "edit" ||
      entry.action === "like_with_artwork" ||
      entry.action === "like_without_artwork";

    const wasKept = entry.action === "keep_in_place" || entry.action === "keep_in_place_no_art";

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
  };

  // Only animate first 20 items to prevent performance issues
  const shouldAnimate = index < 20;
  return (
    <motion.div
      initial={shouldAnimate ? { opacity: 0, x: -20 } : false}
      animate={shouldAnimate ? { opacity: 1, x: 0 } : {}}
      transition={shouldAnimate ? { delay: index * 0.01 } : {}}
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
        {renderMissingBadge()}
        <span className="text-[10px] text-theme-muted">{formatDate(entry.timestamp)}</span>
      </div>
    </motion.div>
  );
}
