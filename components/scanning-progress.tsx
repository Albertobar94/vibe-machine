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
    <div className="flex min-h-[calc(100vh-60px)] items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md space-y-6 text-center"
      >
        {/* Animated folder icon */}
        <div className="relative mx-auto h-20 w-20">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="flex h-20 w-20 items-center justify-center rounded-2xl bg-theme-primary-20"
          >
            <FolderSearch className="h-10 w-10 text-theme-primary" />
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
              className="absolute left-1/2 top-0 -translate-x-1/2"
            >
              <Music className="h-4 w-4 text-theme-primary" />
            </motion.div>
          ))}
        </div>

        {/* Progress text */}
        <div>
          <h3 className="mb-2 text-xl font-semibold text-theme">Scanning for Tracks</h3>
          <p className="text-sm text-theme-muted">
            Looking for audio files in <span className="font-medium text-theme">{folderName}</span>
          </p>
        </div>

        {/* Animated progress bar */}
        <div className="mx-auto w-full max-w-xs">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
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
        <div className="space-y-3 pt-4">
          <p className="text-xs uppercase tracking-wider text-theme-muted">
            Preparing your session
          </p>
          <div className="flex justify-center gap-4">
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
