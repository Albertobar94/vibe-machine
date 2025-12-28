"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  addDestinationFolder,
  addSourceFolder,
  getAllRecentFolders,
  getLastDestination,
  getLastSource,
  getRootFolder,
  type RecentFolder,
  removeFolder,
  setRootFolder,
} from "@/lib/folder-history";
import { logger } from "@/lib/logger";
import { selectFolder } from "@/lib/tauri";

import type { SessionMode } from "../../machines/appMachine";
import { FolderInput } from "./folder-input";
import { ModeSelector } from "./mode-selector";
import { RecentLocationsPanel } from "./recent-locations-panel";
import { RootFolderSettings } from "./root-folder-settings";
import { ShuffleToggle } from "./shuffle-toggle";

interface FolderSelectorProps {
  onStart: (source: string, destination: string, shuffle: boolean, mode: SessionMode) => void;
  sessionMode: SessionMode;
  onSessionModeChange: (mode: SessionMode) => void;
}

function StepLabel({ number, label }: { number: number; label: string }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.08]">
        <span className="text-xs font-bold text-theme">{number}</span>
      </div>
      <label className="text-sm font-semibold text-theme">{label}</label>
    </div>
  );
}

export function FolderSelector({ onStart, sessionMode, onSessionModeChange }: FolderSelectorProps) {
  // Initialize with empty values for SSR compatibility
  const [sourcePath, setSourcePath] = useState<string>("");
  const [destinationPath, setDestinationPath] = useState<string>("");
  const [shuffleMode, setShuffleMode] = useState(false);
  const [showRootSettings, setShowRootSettings] = useState(false);
  const [rootFolder, setRootFolderState] = useState<string>("");
  const [recentFolders, setRecentFolders] = useState<RecentFolder[]>([]);

  // Hydrate from localStorage after mount (client-side only)
  useEffect(() => {
    const timer = setTimeout(() => {
      setSourcePath(getLastSource() || "");
      setDestinationPath(getLastDestination() || "");
      setRootFolderState(getRootFolder() || "");
      setRecentFolders(getAllRecentFolders());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSelectSource = async () => {
    try {
      const startPath = rootFolder || getRootFolder();
      const selected = await selectFolder("Select source folder (contains audio files)", startPath);
      if (selected) {
        setSourcePath(selected);
        addSourceFolder(selected);
        setRecentFolders(getAllRecentFolders());
      }
    } catch (error) {
      logger.error("session", "Error selecting folder", { error });
    }
  };

  const handleSelectDestination = async () => {
    try {
      const startPath = rootFolder || getRootFolder();
      const selected = await selectFolder(
        "Select destination folder (for liked tracks)",
        startPath
      );
      if (selected) {
        setDestinationPath(selected);
        addDestinationFolder(selected);
        setRecentFolders(getAllRecentFolders());
      }
    } catch (error) {
      logger.error("session", "Error selecting folder", { error });
    }
  };

  const handleSetRootFolder = async () => {
    try {
      const selected = await selectFolder("Select root folder (starting point for browsing)");
      if (selected) {
        setRootFolderState(selected);
        setRootFolder(selected);
      }
    } catch (error) {
      logger.error("session", "Error selecting root folder", { error });
    }
  };

  const handleClearRoot = () => {
    setRootFolderState("");
    setRootFolder(undefined);
  };

  const handleClearSource = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSourcePath("");
  };

  const handleClearDestination = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDestinationPath("");
  };

  // Recent locations panel handlers
  const handleSetSourceFromRecent = (path: string) => {
    setSourcePath(path);
    addSourceFolder(path);
    setRecentFolders(getAllRecentFolders());
  };

  const handleSetDestinationFromRecent = (path: string) => {
    setDestinationPath(path);
    addDestinationFolder(path);
    setRecentFolders(getAllRecentFolders());
  };

  const handleSetRootFromRecent = (path: string) => {
    setRootFolderState(path);
    setRootFolder(path);
  };

  const handleRemoveFromRecent = (path: string) => {
    removeFolder(path);
    setRecentFolders(getAllRecentFolders());
    // Clear if currently selected
    if (sourcePath === path) setSourcePath("");
    if (destinationPath === path) setDestinationPath("");
  };

  const handleStart = () => {
    if (sourcePath) {
      onStart(sourcePath, destinationPath, shuffleMode, sessionMode);
    }
  };

  return (
    <div className="grid min-h-[720px] grid-cols-1 gap-6 p-6 lg:grid-cols-12 lg:gap-8 lg:p-8">
      {/* Left Column: Setup Steps */}
      <div className="flex flex-col justify-between space-y-6 lg:col-span-7">
        {/* Step 1: Session Mode */}
        <div className="space-y-6">
          <section>
            <StepLabel number={1} label="Choose Session Mode" />
            <ModeSelector mode={sessionMode} onModeChange={onSessionModeChange} />
          </section>

          {/* Step 2: Folders */}
          <section>
            <StepLabel number={2} label="Select Folders" />
            <div className="space-y-4">
              {/* Root Folder Settings */}
              <RootFolderSettings
                isOpen={showRootSettings}
                onToggle={() => setShowRootSettings(!showRootSettings)}
                rootFolder={rootFolder}
                onSetRootFolder={handleSetRootFolder}
                onClearRoot={handleClearRoot}
              />

              {/* Source Folder */}
              <FolderInput
                id="source-folder"
                label="Source Folder"
                path={sourcePath}
                placeholder="Select folder with audio files..."
                icon="source"
                onSelect={handleSelectSource}
                onClear={handleClearSource}
                testIdPrefix="source-folder"
              />

              {/* Destination Folder - Only in Dig mode */}
              <AnimatePresence>
                {sessionMode === "dig" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                  >
                    <FolderInput
                      id="dest-folder"
                      label="Destination Folder"
                      path={destinationPath}
                      placeholder="Leave empty to mark tracks without moving them"
                      icon="destination"
                      onSelect={handleSelectDestination}
                      onClear={handleClearDestination}
                      testIdPrefix="destination-folder"
                      optional
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>
        </div>

        {/* Step 3: Playback Options */}
        <div className="space-y-6">
          <section>
            <StepLabel number={3} label="Playback Options" />
            <ShuffleToggle enabled={shuffleMode} onToggle={() => setShuffleMode(!shuffleMode)} />
          </section>

          {/* Start Button */}
          <Button
            onClick={handleStart}
            disabled={!sourcePath}
            className="h-14 w-full text-lg font-bold text-black transition-all bg-theme-primary-solid disabled:opacity-40"
            data-testid="start-session-button"
          >
            <Sparkles className="mr-2 h-5 w-5" />
            Start Session
          </Button>
        </div>
      </div>

      {/* Right Column: Recent Locations */}
      <div className="lg:col-span-5">
        <RecentLocationsPanel
          folders={recentFolders}
          currentSource={sourcePath}
          currentDestination={destinationPath}
          currentRoot={rootFolder}
          onSetSource={handleSetSourceFromRecent}
          onSetDestination={handleSetDestinationFromRecent}
          onSetRoot={handleSetRootFromRecent}
          onRemove={handleRemoveFromRecent}
        />
      </div>
    </div>
  );
}
