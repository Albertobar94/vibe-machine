"use client";

import { motion } from "framer-motion";
import { Disc3, Pause, Play } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";

interface ArtworkSectionProps {
  artworkUrl: string | null;
  artworkLoading: boolean;
  isPlaying: boolean;
  title: string;
  onTogglePlayPause: () => void;
}

export function ArtworkSection({
  artworkUrl,
  artworkLoading,
  isPlaying,
  title,
  onTogglePlayPause,
}: ArtworkSectionProps) {
  return (
    <div className="relative flex-shrink-0 lg:w-[320px] xl:w-[400px]">
      <div
        className="group relative aspect-square cursor-pointer overflow-hidden bg-black/50"
        onClick={onTogglePlayPause}
        role="button"
        aria-label={isPlaying ? "Pause" : "Play"}
      >
        {artworkLoading ? (
          <Skeleton className="h-full w-full" />
        ) : artworkUrl ? (
          <motion.img
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            src={artworkUrl}
            alt={`Album artwork for ${title}`}
            className="h-full w-full object-cover"
            data-testid="album-artwork"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3">
            <motion.div
              style={{ willChange: isPlaying ? "transform" : "auto" }}
              animate={isPlaying ? { rotate: 360 } : {}}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            >
              <Disc3 className="h-32 w-32 text-theme-muted opacity-20" />
            </motion.div>
            <p className="text-sm text-theme-muted opacity-50">No Artwork</p>
          </div>
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
          <motion.div
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            className="flex h-24 w-24 items-center justify-center rounded-full bg-theme-primary-solid"
          >
            {isPlaying ? (
              <Pause className="h-10 w-10 text-black" data-testid="pause-button" />
            ) : (
              <Play className="ml-1 h-10 w-10 text-black" data-testid="play-button" />
            )}
          </motion.div>
        </div>
        {isPlaying && (
          <motion.div
            className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-black/85 px-4 py-2 backdrop-blur-md"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <motion.div className="flex h-5 items-end gap-1">
              {[1, 2, 3, 4].map((i) => (
                <motion.div
                  key={i}
                  className="h-5 w-1 origin-bottom rounded-full bg-theme-primary-solid"
                  style={{ willChange: "transform" }}
                  animate={{ scaleY: [0.3, 1, 0.3] }}
                  transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                />
              ))}
            </motion.div>
            <span className="text-sm font-bold text-theme">NOW PLAYING</span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
