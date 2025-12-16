"use client";

import { useState } from "react";
import { Folder, FolderOpen, Music, Sparkles, Shuffle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { selectFolder } from "@/lib/tauri";
import { motion } from "framer-motion";
import { useApp } from "@/lib/store";

interface FolderSelectorProps {
  onStart: (source: string, destination: string) => void;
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
  let result = "";
  let endParts = [];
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
  const [sourcePath, setSourcePath] = useState<string>("");
  const [destinationPath, setDestinationPath] = useState<string>("");
  const [shuffleMode, setShuffleMode] = useState(false);

  const handleSelectSource = async () => {
    try {
      const selected = await selectFolder("Select source folder (contains audio files)");
      if (selected) {
        setSourcePath(selected);
      }
    } catch (error) {
      console.error("Error selecting folder:", error);
    }
  };

  const handleSelectDestination = async () => {
    try {
      const selected = await selectFolder("Select destination folder (for liked tracks)");
      if (selected) {
        setDestinationPath(selected);
      }
    } catch (error) {
      console.error("Error selecting folder:", error);
    }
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
      onStart(sourcePath, destinationPath);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-60px)] p-4 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg"
      >
        <Card
          className="backdrop-blur-xl border"
          style={{
            backgroundColor: "var(--theme-bg-card)",
            borderColor: "var(--theme-border)",
          }}
        >
          <CardHeader className="text-center space-y-6 pb-2">
            {/* Logo */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="flex justify-center"
            >
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-2xl"
                style={{
                  backgroundColor: "var(--theme-primary)",
                  boxShadow: `0 20px 40px rgba(var(--theme-primary-rgb), 0.4)`,
                }}
              >
                <Music className="w-10 h-10 text-black" />
              </div>
            </motion.div>

            <div>
              <CardTitle
                className="text-3xl sm:text-4xl font-bold"
                style={{ color: "var(--theme-primary)" }}
              >
                VIBE MACHINE
              </CardTitle>
              <CardDescription className="text-base mt-2 text-theme-muted">
                Clean your library like a pro
              </CardDescription>
            </div>

            {/* Profile Badge */}
            <Badge
              variant="outline"
              className="mx-auto"
              style={{
                backgroundColor: "rgba(255,255,255,0.05)",
                borderColor: "var(--theme-border)",
                color: "var(--theme-text-muted)",
              }}
            >
              Profile: {profile.name}
            </Badge>
          </CardHeader>

          <CardContent className="space-y-5 pt-4">
            {/* Source Folder */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-theme-muted" htmlFor="source-folder">
                Source Folder
              </label>
              <div className="relative">
                <Button
                  id="source-folder"
                  onClick={handleSelectSource}
                  variant="outline"
                  className="w-full h-14 justify-start text-left font-normal pr-10 overflow-hidden"
                  style={{
                    borderColor: "var(--theme-border)",
                    backgroundColor: "rgba(255,255,255,0.03)",
                  }}
                >
                  <Folder
                    className="mr-3 h-5 w-5 flex-shrink-0"
                    style={{
                      color: sourcePath ? "var(--theme-primary)" : "var(--theme-text-muted)",
                    }}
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
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md hover:bg-white/10 transition-colors"
                    aria-label="Clear source folder"
                  >
                    <X className="w-4 h-4 text-theme-muted" />
                  </button>
                )}
              </div>
            </div>

            {/* Destination Folder */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-theme-muted" htmlFor="dest-folder">
                Destination Folder{" "}
                <span style={{ color: "rgba(255,255,255,0.3)" }}>(optional)</span>
              </label>
              <div className="relative">
                <Button
                  id="dest-folder"
                  onClick={handleSelectDestination}
                  variant="outline"
                  className="w-full h-14 justify-start text-left font-normal pr-10 overflow-hidden"
                  style={{
                    borderColor: "var(--theme-border)",
                    backgroundColor: "rgba(255,255,255,0.03)",
                  }}
                >
                  <FolderOpen
                    className="mr-3 h-5 w-5 flex-shrink-0"
                    style={{
                      color: destinationPath ? "var(--theme-primary)" : "var(--theme-text-muted)",
                    }}
                  />
                  <span
                    className={`truncate ${destinationPath ? "text-theme" : "text-theme-muted"}`}
                    title={destinationPath || "Keep in place"}
                  >
                    {destinationPath ? truncatePath(destinationPath) : "Keep in place"}
                  </span>
                </Button>
                {destinationPath && (
                  <button
                    onClick={handleClearDestination}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md hover:bg-white/10 transition-colors"
                    aria-label="Clear destination folder"
                  >
                    <X className="w-4 h-4 text-theme-muted" />
                  </button>
                )}
              </div>
              <p className="text-xs text-theme-muted">
                Leave empty to mark tracks without moving them
              </p>
            </div>

            {/* Shuffle Toggle */}
            <div
              className="flex items-center justify-between p-4 rounded-xl border"
              style={{
                borderColor: "var(--theme-border)",
                backgroundColor: "rgba(255,255,255,0.03)",
              }}
            >
              <div className="flex items-center gap-3">
                <Shuffle
                  className="w-5 h-5"
                  style={{
                    color: shuffleMode ? "var(--theme-primary)" : "var(--theme-text-muted)",
                  }}
                />
                <div>
                  <p className="text-sm font-medium text-theme">Shuffle Mode</p>
                  <p className="text-xs text-theme-muted">Randomize playback order</p>
                </div>
              </div>
              <Button
                onClick={() => setShuffleMode(!shuffleMode)}
                size="sm"
                className="min-w-16"
                style={{
                  backgroundColor: shuffleMode ? "var(--theme-primary)" : "rgba(255,255,255,0.1)",
                  color: shuffleMode ? "#000" : "var(--theme-text-muted)",
                }}
                aria-pressed={shuffleMode}
              >
                {shuffleMode ? "ON" : "OFF"}
              </Button>
            </div>

            {/* Start Button */}
            <Button
              onClick={handleStart}
              disabled={!sourcePath}
              className="w-full h-14 text-lg font-bold shadow-xl transition-all disabled:opacity-40"
              style={{
                backgroundColor: "var(--theme-primary)",
                color: "#000",
                boxShadow: sourcePath ? `0 15px 40px rgba(var(--theme-primary-rgb), 0.4)` : "none",
              }}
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
