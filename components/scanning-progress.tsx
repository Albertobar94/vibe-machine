"use client";

import { motion } from "framer-motion";
import { FolderSearch, Music } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface ScanningProgressProps {
  folderPath?: string;
}

export function ScanningProgress({ folderPath }: ScanningProgressProps) {
  // Get folder name from path
  const folderName = folderPath?.split("/").pop() || "folder";

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-60px)] p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center space-y-6 max-w-md w-full"
      >
        {/* Animated folder icon */}
        <div className="relative w-20 h-20 mx-auto">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="w-20 h-20 rounded-2xl bg-theme-primary-20 flex items-center justify-center"
          >
            <FolderSearch className="w-10 h-10 text-theme-primary" />
          </motion.div>
          {/* Floating music notes */}
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 0, x: 0 }}
              animate={{
                opacity: [0, 1, 0],
                y: [-10, -30],
                x: [0, (i - 1) * 15],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                delay: i * 0.3,
              }}
              className="absolute top-0 left-1/2 -translate-x-1/2"
            >
              <Music className="w-4 h-4 text-theme-primary" />
            </motion.div>
          ))}
        </div>

        {/* Progress text */}
        <div>
          <h3 className="text-xl font-semibold text-theme mb-2">Scanning for Tracks</h3>
          <p className="text-theme-muted text-sm">
            Looking for audio files in <span className="font-medium text-theme">{folderName}</span>
          </p>
        </div>

        {/* Animated progress bar */}
        <div className="w-full max-w-xs mx-auto">
          <div className="h-1.5 rounded-full overflow-hidden bg-white/10">
            <motion.div
              className="h-full bg-theme-primary-solid"
              initial={{ x: "-100%" }}
              animate={{ x: "100%" }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              style={{ width: "40%" }}
            />
          </div>
        </div>

        {/* Skeleton preview of what's loading */}
        <div className="pt-4 space-y-3">
          <p className="text-xs text-theme-muted uppercase tracking-wider">Preparing your session</p>
          <div className="flex gap-4 justify-center">
            <div className="space-y-2">
              <Skeleton className="h-16 w-16 rounded-lg" />
              <Skeleton className="h-2 w-16" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-16 w-16 rounded-lg" />
              <Skeleton className="h-2 w-16" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-16 w-16 rounded-lg" />
              <Skeleton className="h-2 w-16" />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
