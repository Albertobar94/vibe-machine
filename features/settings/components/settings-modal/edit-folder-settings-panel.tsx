"use client";

import { FolderEdit, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { logger } from "@/lib/logger";
import { selectFolder } from "@/lib/tauri";
import { cn } from "@/lib/utils";

interface EditFolderSettingsPanelProps {
  settings: { enabled: boolean; folderPath: string };
  onUpdate: (settings: { enabled: boolean; folderPath: string }) => void;
}

export function EditFolderSettingsPanel({ settings, onUpdate }: EditFolderSettingsPanelProps) {
  const handleToggle = () => {
    onUpdate({ ...settings, enabled: !settings.enabled });
  };

  const handleSelectFolder = async () => {
    if (!isFeatureEnabled("editFolder")) {
      return;
    }
    try {
      const folder = await selectFolder("Select Edit Folder");
      if (folder) {
        onUpdate({ ...settings, folderPath: folder });
      }
    } catch (error) {
      logger.error("settings", "Failed to select folder", { error });
    }
  };

  const handleClearFolder = () => {
    onUpdate({ ...settings, folderPath: "" });
  };

  return (
    <div className="space-y-6">
      {/* Description */}
      <div>
        <h3 className="mb-2 text-lg font-bold text-theme-primary">Edit Folder</h3>
        <p className="text-sm text-theme-muted">
          Enable an optional folder for tracks that need editing or improvements. Tracks sent to
          this folder will be marked for later processing.
        </p>
      </div>

      {/* Enable Toggle */}
      <div className="rounded-xl border bg-white/[0.03] p-5 border-theme">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h4 className="text-sm font-bold text-theme">Enable Edit Folder</h4>
            <p className="mt-1 text-xs text-theme-muted">
              Show the "Edit" button (E key) during track review
            </p>
          </div>
          <button
            onClick={handleToggle}
            className={cn(
              "relative inline-flex h-6 w-11 items-center rounded-full ring-theme-primary transition-colors focus:outline-none focus:ring-2",
              settings.enabled ? "bg-green-500" : "bg-gray-600"
            )}
            role="switch"
            aria-checked={settings.enabled}
            aria-label="Toggle edit folder feature"
            data-testid="edit-folder-toggle"
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                settings.enabled ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </div>

      {/* Folder Selection - Only shown when enabled */}
      {settings.enabled && (
        <div className="space-y-4 rounded-xl border bg-white/[0.03] p-5 border-theme">
          <div>
            <h4 className="mb-1 text-sm font-bold text-theme">Edit Folder Location</h4>
            <p className="text-xs text-theme-muted">
              Choose where tracks marked for editing will be moved
            </p>
          </div>

          {settings.folderPath ? (
            <div className="space-y-2">
              <div className="border-theme-primary/30 break-all rounded-lg border p-3 font-mono text-sm text-theme-primary bg-theme-primary-10">
                {settings.folderPath}
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleSelectFolder}
                  variant="outline"
                  className="flex-1 border-theme"
                >
                  <FolderEdit className="mr-2 h-4 w-4" />
                  Change Folder
                </Button>
                <Button onClick={handleClearFolder} variant="ghost" className="px-4">
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <Button
              onClick={handleSelectFolder}
              className="w-full py-6 text-black bg-theme-primary-solid"
              data-testid="edit-folder-select-button"
            >
              <FolderEdit className="mr-2 h-4 w-4" />
              Select Edit Folder
            </Button>
          )}
        </div>
      )}

      {/* Info Box */}
      <div className="border-theme-success/20 rounded-xl border bg-theme-success/10 p-5 text-sm">
        <p className="text-theme">
          <strong className="text-theme-success">💡 Pro Tip:</strong>{" "}
          <span className="text-theme-muted">
            Use the Edit folder for tracks that have good potential but need improvements like
            better EQ, mastering, or metadata corrections.
          </span>
        </p>
      </div>
    </div>
  );
}
