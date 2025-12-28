"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRight,
  Clock,
  Folder,
  FolderOpen,
  FolderOutput,
  FolderRoot,
  Music4,
  X,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { RecentFolder } from "@/lib/folder-history";

import { truncatePath } from "./utils";

interface RecentLocationsPanelProps {
  folders: RecentFolder[];
  currentSource: string;
  currentDestination: string;
  currentRoot: string;
  onSetSource: (path: string) => void;
  onSetDestination: (path: string) => void;
  onSetRoot: (path: string) => void;
  onRemove: (path: string) => void;
}

export function RecentLocationsPanel({
  folders,
  currentSource,
  currentDestination,
  currentRoot,
  onSetSource,
  onSetDestination,
  onSetRoot,
  onRemove,
}: RecentLocationsPanelProps) {
  if (folders.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <div className="mb-3 flex items-center gap-2 border-b border-white/5 pb-3">
          <div className="flex h-5 w-5 items-center justify-center rounded bg-white/[0.05]">
            <Clock className="h-3 w-3 text-theme-muted" />
          </div>
          <h3 className="text-sm font-semibold text-theme">Recent Locations</h3>
        </div>
        <p className="py-4 text-center text-xs text-theme-muted">
          No recent folders yet. Select a folder to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col rounded-xl border border-white/10 bg-white/[0.02] p-4">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between border-b border-white/5 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded border border-white/10 bg-white/[0.05]">
            <Clock className="h-3 w-3 text-theme-muted" />
          </div>
          <h3 className="text-sm font-semibold text-theme">Recent Locations</h3>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-xs text-theme-muted">
          {folders.length}
        </span>
      </div>

      {/* Scrollable list */}
      <div className="custom-scrollbar flex-1 space-y-1.5 overflow-y-auto pr-1">
        <AnimatePresence>
          {folders.map((folder, index) => {
            const isSource = folder.path === currentSource;
            const isDestination = folder.path === currentDestination;
            const isRoot = folder.path === currentRoot;
            const folderName = folder.path.split("/").pop() || folder.path;
            const parentPath = folder.path.split("/").slice(0, -1).join("/");

            return (
              <motion.div
                key={folder.path}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: index * 0.03 }}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className={`group w-full rounded-lg border p-2 text-left transition-all ${
                        isSource
                          ? "border-theme-primary/50 bg-theme-primary/5"
                          : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05]"
                      } `}
                      title={folder.path}
                    >
                      <div className="flex items-center gap-2.5">
                        {/* Folder icon */}
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                            isSource
                              ? "text-black bg-theme-primary-solid"
                              : "border border-white/10 bg-white/[0.05] text-theme-muted group-hover:text-theme"
                          } `}
                        >
                          <FolderOpen className="h-4 w-4" />
                        </div>

                        {/* Folder info */}
                        <div className="min-w-0 flex-1">
                          <div className="mb-0.5 flex items-center gap-1.5">
                            <span
                              className={`truncate text-xs font-medium ${
                                isSource ? "text-theme-primary" : "text-theme"
                              }`}
                            >
                              {folderName}
                            </span>
                            {/* Badges */}
                            {isSource && (
                              <span className="border-theme-primary/30 inline-flex shrink-0 items-center gap-1 rounded border bg-theme-primary/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-theme-primary">
                                <Folder className="h-2.5 w-2.5" />
                                SRC
                              </span>
                            )}
                            {isDestination && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded border border-blue-500/30 bg-blue-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-blue-400">
                                <FolderOutput className="h-2.5 w-2.5" />
                                DST
                              </span>
                            )}
                            {isRoot && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded border border-orange-500/30 bg-orange-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-orange-400">
                                <FolderRoot className="h-2.5 w-2.5" />
                                ROOT
                              </span>
                            )}
                          </div>
                          <span className="block truncate font-mono text-xs text-theme-muted">
                            {truncatePath(parentPath, 30)}
                          </span>
                        </div>

                        {/* Track count */}
                        {folder.trackCount !== undefined && (
                          <div
                            className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium ${
                              isSource
                                ? "border-theme-primary/30 bg-theme-primary/10 text-theme-primary"
                                : "border-white/10 bg-white/[0.03] text-theme-muted group-hover:text-theme"
                            } `}
                          >
                            <Music4 className="h-3 w-3" />
                            <span className="font-mono">
                              {folder.trackCount > 999
                                ? `${(folder.trackCount / 1000).toFixed(1)}k`
                                : folder.trackCount}
                            </span>
                          </div>
                        )}

                        <ChevronRight
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            isSource
                              ? "text-theme-primary"
                              : "text-theme-muted group-hover:text-theme"
                          }`}
                        />
                      </div>
                    </button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onClick={() => onSetSource(folder.path)}>
                      <Folder className="mr-2 h-4 w-4" />
                      <span>Set as Source</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onSetDestination(folder.path)}>
                      <FolderOutput className="mr-2 h-4 w-4" />
                      <span>Set as Destination</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onSetRoot(folder.path)}>
                      <FolderRoot className="mr-2 h-4 w-4" />
                      <span>Set as Root</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onRemove(folder.path)}
                      className="text-red-400 focus:text-red-400"
                    >
                      <X className="mr-2 h-4 w-4" />
                      <span>Remove from History</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Bottom hint */}
      <div className="mt-3 border-t border-white/5 pt-3">
        <div className="flex items-center gap-1.5 text-xs text-theme-muted">
          <div className="bg-theme-muted h-1 w-1 rounded-full" />
          <span>Click any folder for options</span>
        </div>
      </div>
    </div>
  );
}
