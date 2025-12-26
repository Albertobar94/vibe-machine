"use client";

import { motion } from "framer-motion";
import { Music, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  addDestinationFolder,
  addSourceFolder,
  getLastDestination,
  getLastSource,
  getRecentDestinations,
  getRecentSources,
  getRootFolder,
  removeFromDestinations,
  removeFromSources,
  setRootFolder,
} from "@/lib/folder-history";
import { logger } from "@/lib/logger";
import { useApp } from "@/lib/store";
import { selectFolder } from "@/lib/tauri";

import { FolderInput } from "./folder-input";
import { RootFolderSettings } from "./root-folder-settings";
import { ShuffleToggle } from "./shuffle-toggle";

interface FolderSelectorProps {
  onStart: (source: string, destination: string, shuffle: boolean) => void;
}

export function FolderSelector({ onStart }: FolderSelectorProps) {
  const { profile } = useApp();

  // Initialize with empty values for SSR compatibility
  const [sourcePath, setSourcePath] = useState<string>("");
  const [destinationPath, setDestinationPath] = useState<string>("");
  const [shuffleMode, setShuffleMode] = useState(false);
  const [showSourceDropdown, setShowSourceDropdown] = useState(false);
  const [showDestDropdown, setShowDestDropdown] = useState(false);
  const [showRootSettings, setShowRootSettings] = useState(false);
  const [rootFolder, setRootFolderState] = useState<string>("");
  const [recentSources, setRecentSources] = useState<string[]>([]);
  const [recentDestinations, setRecentDestinations] = useState<string[]>([]);

  // Hydrate from localStorage after mount (client-side only)
  useEffect(() => {
    const timer = setTimeout(() => {
      setSourcePath(getLastSource() || "");
      setDestinationPath(getLastDestination() || "");
      setRootFolderState(getRootFolder() || "");
      setRecentSources(getRecentSources());
      setRecentDestinations(getRecentDestinations());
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
        setRecentSources(getRecentSources());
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
        setRecentDestinations(getRecentDestinations());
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

  const handleSelectRecentSource = (path: string) => {
    setSourcePath(path);
    setShowSourceDropdown(false);
  };

  const handleSelectRecentDestination = (path: string) => {
    setDestinationPath(path);
    setShowDestDropdown(false);
  };

  const handleRemoveSource = (e: React.MouseEvent, path: string) => {
    e.stopPropagation();
    removeFromSources(path);
    setRecentSources(getRecentSources());
    if (sourcePath === path) setSourcePath("");
  };

  const handleRemoveDestination = (e: React.MouseEvent, path: string) => {
    e.stopPropagation();
    removeFromDestinations(path);
    setRecentDestinations(getRecentDestinations());
    if (destinationPath === path) setDestinationPath("");
  };

  const handleClearSource = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSourcePath("");
  };

  const handleClearDestination = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDestinationPath("");
  };

  const handleStart = () => {
    if (sourcePath) {
      onStart(sourcePath, destinationPath, shuffleMode);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center p-4 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <Card className="border bg-theme-card backdrop-blur-xl border-theme">
          <CardHeader className="space-y-6 pb-2 text-center">
            {/* Logo */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="flex justify-center"
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-theme-primary-solid">
                <Music className="h-10 w-10 text-black" />
              </div>
            </motion.div>

            <div>
              <CardTitle className="text-3xl font-bold text-theme-primary sm:text-4xl">
                VIBE MACHINE
              </CardTitle>
              <CardDescription className="mt-2 text-base text-theme-muted">
                Clean your library like a pro
              </CardDescription>
            </div>

            {/* Profile Badge */}
            <Badge variant="outline" className="mx-auto bg-white/5 text-theme-muted border-theme">
              Profile: {profile.name}
            </Badge>
          </CardHeader>

          <CardContent className="space-y-5 pt-4">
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
              recentFolders={recentSources}
              showRecentDropdown={showSourceDropdown}
              onToggleRecent={() => setShowSourceDropdown(!showSourceDropdown)}
              onSelectRecent={handleSelectRecentSource}
              onRemoveRecent={handleRemoveSource}
              recentLabel="Recent folders"
              testIdPrefix="source-folder"
            />

            {/* Destination Folder */}
            <FolderInput
              id="dest-folder"
              label="Destination Folder"
              path={destinationPath}
              placeholder="Leave empty to mark tracks without moving them"
              icon="destination"
              onSelect={handleSelectDestination}
              onClear={handleClearDestination}
              recentFolders={recentDestinations}
              showRecentDropdown={showDestDropdown}
              onToggleRecent={() => setShowDestDropdown(!showDestDropdown)}
              onSelectRecent={handleSelectRecentDestination}
              onRemoveRecent={handleRemoveDestination}
              recentLabel="Recent destinations"
              testIdPrefix="destination-folder"
              optional
            />

            {/* Shuffle Toggle */}
            <ShuffleToggle enabled={shuffleMode} onToggle={() => setShuffleMode(!shuffleMode)} />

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
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

// Re-export sub-components
export { FolderInput } from "./folder-input";
export { RecentFoldersDropdown } from "./recent-folders-dropdown";
export { RootFolderSettings } from "./root-folder-settings";
export { ShuffleToggle } from "./shuffle-toggle";
export { truncatePath } from "./utils";
