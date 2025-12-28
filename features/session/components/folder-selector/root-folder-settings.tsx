"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Folder, Settings, X } from "lucide-react";

import { Button } from "@/components/ui/button";

import { truncatePath } from "./utils";

interface RootFolderSettingsProps {
  isOpen: boolean;
  onToggle: () => void;
  rootFolder: string;
  onSetRootFolder: () => void;
  onClearRoot: () => void;
}

export function RootFolderSettings({
  isOpen,
  onToggle,
  rootFolder,
  onSetRootFolder,
  onClearRoot,
}: RootFolderSettingsProps) {
  return (
    <div className="space-y-2 border-b border-white/10 pb-4">
      <button
        onClick={onToggle}
        className="flex items-center gap-2 text-sm font-medium text-theme-muted transition-colors hover:text-theme"
        data-testid="root-folder-settings-toggle"
      >
        <Settings className="h-4 w-4" />
        <span>Folder Browser Settings</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="space-y-2 overflow-hidden"
          >
            <p className="text-xs text-theme-muted">
              Set a root folder to start browsing from (e.g., Downloads, Music)
            </p>
            <div className="flex gap-2">
              <Button
                onClick={onSetRootFolder}
                variant="outline"
                size="sm"
                className={`flex-1 border-white/10 ${rootFolder ? "bg-theme-primary-10" : "bg-white/[0.03]"}`}
                data-testid="set-root-folder-button"
              >
                <Folder className="mr-2 h-4 w-4" />
                {rootFolder ? truncatePath(rootFolder, 30) : "Set Root Folder"}
              </Button>
              {rootFolder && (
                <Button
                  onClick={onClearRoot}
                  variant="outline"
                  size="sm"
                  className="border-white/10 bg-white/[0.03]"
                  data-testid="clear-root-folder-button"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
