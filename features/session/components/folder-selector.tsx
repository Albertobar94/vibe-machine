"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Clock,
  Folder,
  FolderOpen,
  Music,
  Settings,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import React from "react";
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
import { useApp } from "@/lib/store";
import { selectFolder } from "@/lib/tauri";

interface FolderSelectorProps {
  onStart: (source: string, destination: string, shuffle: boolean) => void;
}

function truncatePath(path: string, maxLength: number = 40): string {
  if (path.length <= maxLength) return path;

  const parts = path.split("/");
  const filename = parts[parts.length - 1];

  // If just the filename is too long, truncate it
  if (filename.length > maxLength - 5) {
    return "..." + filename.slice(-(maxLength - 3));
  }

  // Otherwise, show start and end
  const endParts = [];
  let remaining = maxLength - 3; // for '...'

  // Add filename and work backwards
  for (let i = parts.length - 1; i >= 0 && remaining > 0; i--) {
    if (parts[i].length + 1 <= remaining) {
      endParts.unshift(parts[i]);
      remaining -= parts[i].length + 1;
    } else {
      break;
    }
  }

  return ".../" + endParts.join("/");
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
      console.error("Error selecting folder:", error);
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
      console.error("Error selecting folder:", error);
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
      console.error("Error selecting root folder:", error);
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
            <div className="space-y-2 border-b pb-4 border-theme">
              <button
                onClick={() => setShowRootSettings(!showRootSettings)}
                className="flex items-center gap-2 text-sm font-medium text-theme-muted transition-colors hover:text-theme"
                data-testid="root-folder-settings-toggle"
              >
                <Settings className="h-4 w-4" />
                <span>Folder Browser Settings</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${showRootSettings ? "rotate-180" : ""}`}
                />
              </button>

              <AnimatePresence>
                {showRootSettings && (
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
                        onClick={handleSetRootFolder}
                        variant="outline"
                        size="sm"
                        className={`flex-1 border-theme ${rootFolder ? "bg-theme-primary-10" : "bg-white/[0.03]"}`}
                        data-testid="set-root-folder-button"
                      >
                        <Folder className="mr-2 h-4 w-4" />
                        {rootFolder ? truncatePath(rootFolder, 30) : "Set Root Folder"}
                      </Button>
                      {rootFolder && (
                        <Button
                          onClick={handleClearRoot}
                          variant="outline"
                          size="sm"
                          className="bg-white/[0.03] border-theme"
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

            {/* Source Folder */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-theme-muted" htmlFor="source-folder">
                Source Folder
              </label>
              <div className="space-y-2">
                <div className="relative">
                  <Button
                    id="source-folder"
                    onClick={handleSelectSource}
                    variant="outline"
                    className="h-14 w-full justify-start overflow-hidden bg-white/[0.03] pr-10 text-left font-normal border-theme"
                    aria-label="Select source folder containing tracks to review"
                    data-testid="source-folder-button"
                  >
                    <Folder
                      className={`mr-3 h-5 w-5 flex-shrink-0 ${sourcePath ? "text-theme-primary" : "text-theme-muted"}`}
                    />
                    <span
                      className={`truncate ${sourcePath ? "text-theme" : "text-theme-muted"}`}
                      title={sourcePath || "Select folder with audio files..."}
                    >
                      {sourcePath ? truncatePath(sourcePath) : "Select folder with audio files..."}
                    </span>
                  </Button>
                  {sourcePath && (
                    <button
                      onClick={handleClearSource}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 transition-colors hover:bg-white/10"
                      aria-label="Clear source folder"
                      data-testid="clear-source-button"
                    >
                      <X className="h-4 w-4 text-theme-muted" />
                    </button>
                  )}
                </div>

                {/* Recent Sources Dropdown */}
                {recentSources.length > 0 && (
                  <div className="relative">
                    <button
                      onClick={() => setShowSourceDropdown(!showSourceDropdown)}
                      className="flex items-center gap-2 text-xs text-theme-muted transition-colors hover:text-theme"
                      data-testid="recent-sources-toggle"
                    >
                      <Clock className="h-3 w-3" />
                      <span>Recent folders ({recentSources.length})</span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform ${
                          showSourceDropdown ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    <AnimatePresence>
                      {showSourceDropdown && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="mt-2 overflow-hidden rounded-lg border bg-theme-card border-theme"
                          data-testid="recent-sources-dropdown"
                        >
                          <div className="max-h-40 overflow-y-auto">
                            {recentSources.map((path, idx) => (
                              <button
                                key={idx}
                                onClick={() => handleSelectRecentSource(path)}
                                className="group flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-white/5"
                              >
                                <span
                                  className="truncate text-theme-muted group-hover:text-theme"
                                  title={path}
                                >
                                  {truncatePath(path, 35)}
                                </span>
                                <button
                                  onClick={(e) => handleRemoveSource(e, path)}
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
                )}
              </div>
            </div>

            {/* Destination Folder */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-theme-muted" htmlFor="dest-folder">
                Destination Folder <span className="text-white/30">(optional)</span>
              </label>
              <div className="space-y-2">
                <div className="relative">
                  <Button
                    id="dest-folder"
                    onClick={handleSelectDestination}
                    variant="outline"
                    className="h-14 w-full justify-start overflow-hidden bg-white/[0.03] pr-10 text-left font-normal border-theme"
                    data-testid="destination-folder-button"
                  >
                    <FolderOpen
                      className={`mr-3 h-5 w-5 flex-shrink-0 ${destinationPath ? "text-theme-primary" : "text-theme-muted"}`}
                    />
                    <span
                      className={`truncate ${destinationPath ? "text-theme" : "text-theme-muted"}`}
                      title={destinationPath || "Keep in place"}
                    >
                      {destinationPath
                        ? truncatePath(destinationPath)
                        : "Leave empty to mark tracks without moving them"}
                    </span>
                  </Button>
                  {destinationPath && (
                    <button
                      onClick={handleClearDestination}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 transition-colors hover:bg-white/10"
                      aria-label="Clear destination folder"
                      data-testid="clear-destination-button"
                    >
                      <X className="h-4 w-4 text-theme-muted" />
                    </button>
                  )}
                </div>

                {/* Recent Destinations Dropdown */}
                {recentDestinations.length > 0 && (
                  <div className="relative">
                    <button
                      onClick={() => setShowDestDropdown(!showDestDropdown)}
                      className="flex items-center gap-2 text-xs text-theme-muted transition-colors hover:text-theme"
                      data-testid="recent-destinations-toggle"
                    >
                      <Clock className="h-3 w-3" />
                      <span>Recent destinations ({recentDestinations.length})</span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform ${
                          showDestDropdown ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    <AnimatePresence>
                      {showDestDropdown && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="mt-2 overflow-hidden rounded-lg border bg-theme-card border-theme"
                          data-testid="recent-destinations-dropdown"
                        >
                          <div className="max-h-40 overflow-y-auto">
                            {recentDestinations.map((path, idx) => (
                              <button
                                key={idx}
                                onClick={() => handleSelectRecentDestination(path)}
                                className="group flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-white/5"
                              >
                                <span
                                  className="truncate text-theme-muted group-hover:text-theme"
                                  title={path}
                                >
                                  {truncatePath(path, 35)}
                                </span>
                                <button
                                  onClick={(e) => handleRemoveDestination(e, path)}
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
                )}
              </div>
            </div>

            {/* Shuffle Toggle */}
            <div className="flex items-center justify-between rounded-xl border bg-white/[0.03] p-4 border-theme">
              <div className="flex items-center gap-3">
                <Shuffle
                  className={`h-5 w-5 ${shuffleMode ? "text-theme-primary" : "text-theme-muted"}`}
                />
                <div>
                  <p className="text-sm font-medium text-theme">Shuffle Mode</p>
                  <p className="text-xs text-theme-muted">Randomize playback order</p>
                </div>
              </div>
              <Button
                onClick={() => setShuffleMode(!shuffleMode)}
                size="sm"
                className={`min-w-16 ${shuffleMode ? "text-black bg-theme-primary-solid" : "bg-white/10 text-theme-muted"}`}
                aria-pressed={shuffleMode}
                data-testid="shuffle-toggle"
              >
                {shuffleMode ? "ON" : "OFF"}
              </Button>
            </div>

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
