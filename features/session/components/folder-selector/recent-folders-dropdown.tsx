"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Clock, X } from "lucide-react";
import React from "react";

import { truncatePath } from "./utils";

interface RecentFoldersDropdownProps {
  isOpen: boolean;
  onToggle: () => void;
  folders: string[];
  onSelect: (path: string) => void;
  onRemove: (e: React.MouseEvent, path: string) => void;
  label: string;
  testId?: string;
}

export function RecentFoldersDropdown({
  isOpen,
  onToggle,
  folders,
  onSelect,
  onRemove,
  label,
  testId,
}: RecentFoldersDropdownProps) {
  if (folders.length === 0) return null;

  return (
    <div className="relative">
      <button
        onClick={onToggle}
        className="flex items-center gap-2 text-xs text-theme-muted transition-colors hover:text-theme"
        data-testid={testId}
      >
        <Clock className="h-3 w-3" />
        <span>
          {label} ({folders.length})
        </span>
        <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-2 overflow-hidden rounded-lg border bg-theme-card border-theme"
            data-testid={`${testId}-dropdown`}
          >
            <div className="max-h-40 overflow-y-auto">
              {folders.map((path, idx) => (
                <button
                  key={idx}
                  onClick={() => onSelect(path)}
                  className="group flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-white/5"
                >
                  <span className="truncate text-theme-muted group-hover:text-theme" title={path}>
                    {truncatePath(path, 35)}
                  </span>
                  <button
                    onClick={(e) => onRemove(e, path)}
                    className="rounded p-1 opacity-0 hover:bg-white/10 group-hover:opacity-100"
                  >
                    <X className="h-3 w-3 text-theme-muted" />
                  </button>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
