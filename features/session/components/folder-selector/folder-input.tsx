"use client";

import { Folder, FolderOpen, X } from "lucide-react";
import React from "react";

import { Button } from "@/components/ui/button";

import { RecentFoldersDropdown } from "./recent-folders-dropdown";
import { truncatePath } from "./utils";

interface FolderInputProps {
  id: string;
  label: string;
  path: string;
  placeholder: string;
  icon: "source" | "destination";
  onSelect: () => void;
  onClear: (e: React.MouseEvent) => void;
  recentFolders: string[];
  showRecentDropdown: boolean;
  onToggleRecent: () => void;
  onSelectRecent: (path: string) => void;
  onRemoveRecent: (e: React.MouseEvent, path: string) => void;
  recentLabel: string;
  testIdPrefix: string;
  optional?: boolean;
}

export function FolderInput({
  id,
  label,
  path,
  placeholder,
  icon,
  onSelect,
  onClear,
  recentFolders,
  showRecentDropdown,
  onToggleRecent,
  onSelectRecent,
  onRemoveRecent,
  recentLabel,
  testIdPrefix,
  optional = false,
}: FolderInputProps) {
  const Icon = icon === "source" ? Folder : FolderOpen;

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-theme-muted" htmlFor={id}>
        {label} {optional && <span className="text-white/30">(optional)</span>}
      </label>
      <div className="space-y-2">
        <div className="relative">
          <Button
            id={id}
            onClick={onSelect}
            variant="outline"
            className="h-14 w-full justify-start overflow-hidden bg-white/[0.03] pr-10 text-left font-normal border-theme"
            aria-label={`Select ${label.toLowerCase()}`}
            data-testid={`${testIdPrefix}-button`}
          >
            <Icon
              className={`mr-3 h-5 w-5 flex-shrink-0 ${path ? "text-theme-primary" : "text-theme-muted"}`}
            />
            <span
              className={`truncate ${path ? "text-theme" : "text-theme-muted"}`}
              title={path || placeholder}
            >
              {path ? truncatePath(path) : placeholder}
            </span>
          </Button>
          {path && (
            <button
              onClick={onClear}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 transition-colors hover:bg-white/10"
              aria-label={`Clear ${label.toLowerCase()}`}
              data-testid={`clear-${testIdPrefix}-button`}
            >
              <X className="h-4 w-4 text-theme-muted" />
            </button>
          )}
        </div>

        <RecentFoldersDropdown
          isOpen={showRecentDropdown}
          onToggle={onToggleRecent}
          folders={recentFolders}
          onSelect={onSelectRecent}
          onRemove={onRemoveRecent}
          label={recentLabel}
          testId={`recent-${testIdPrefix}-toggle`}
        />
      </div>
    </div>
  );
}
