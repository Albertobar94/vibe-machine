"use client";

import { motion } from "framer-motion";
import { Disc3, ImageMinus, Loader2, Zap } from "lucide-react";
import React, { useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { removeArtwork } from "@/lib/tauri";

interface ArtworkSectionProps {
  artworkUrl: string | null;
  artworkLoading: boolean;
  isPlaying: boolean;
  title: string;
  trackPath: string;
  onArtworkRemoved?: () => void;
  smartPlayActive?: boolean;
}

// Animated bars component for Now Playing indicator
function AnimatedBars() {
  return (
    <div className="flex h-3 items-end gap-[2px]">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-[3px] rounded-sm bg-theme-primary"
          animate={{
            height: ["40%", "100%", "60%", "100%", "40%"],
          }}
          transition={{
            duration: 0.8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.15,
          }}
        />
      ))}
    </div>
  );
}

export function ArtworkSection({
  artworkUrl,
  artworkLoading,
  isPlaying,
  title,
  trackPath,
  onArtworkRemoved,
  smartPlayActive = false,
}: ArtworkSectionProps) {
  const [isRemoving, setIsRemoving] = useState(false);

  const handleRemoveArtwork = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRemoving(true);
    try {
      await removeArtwork(trackPath);
      onArtworkRemoved?.();
    } catch (error) {
      console.error("Failed to remove artwork:", error);
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="group relative flex items-center justify-center p-5 lg:p-6">
      {/* Ambient Reflection Glow */}
      <div className="pointer-events-none absolute -inset-4 -z-10 rounded-full bg-gradient-to-b from-[rgb(var(--theme-primary-rgb)_/_0.2)] to-transparent opacity-30 blur-3xl" />

      <div className="relative aspect-square w-full max-w-[500px] overflow-hidden rounded-xl border border-white/5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)]">
        {artworkLoading ? (
          <Skeleton className="h-full w-full" />
        ) : artworkUrl ? (
          <motion.img
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.7 }}
            src={artworkUrl}
            alt={`Album artwork for ${title}`}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            data-testid="album-artwork"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-black/50">
            <motion.div
              style={{ willChange: isPlaying ? "transform" : "auto" }}
              animate={isPlaying ? { rotate: 360 } : {}}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            >
              <Disc3 className="h-24 w-24 text-theme-muted opacity-20" />
            </motion.div>
            <p className="text-sm text-theme-muted opacity-50">No Artwork</p>
          </div>
        )}

        {/* Hover Overlay - Only Remove Artwork button */}
        {artworkUrl && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 backdrop-blur-[2px] transition-opacity duration-300 group-hover:opacity-100">
            <Button
              variant="outline"
              className="h-auto cursor-pointer space-x-2 rounded-full border-white/20 px-5 py-2.5 text-white transition-all hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
              onClick={handleRemoveArtwork}
              disabled={isRemoving}
            >
              {isRemoving ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span className="text-sm font-medium">Removing...</span>
                </>
              ) : (
                <>
                  <ImageMinus size={18} />
                  <span className="text-sm font-medium">Remove Artwork</span>
                </>
              )}
            </Button>
          </div>
        )}

        {/* Smart Play Active Badge (top-left) */}
        {smartPlayActive && (
          <div className="absolute left-3 top-3 z-20 flex items-center gap-1.5 rounded-full px-2.5 py-1 shadow-lg bg-theme-primary-solid">
            <Zap size={12} className="fill-black text-black" />
            <span className="text-[9px] font-bold uppercase tracking-widest text-black">
              Smart Play Active
            </span>
          </div>
        )}

        {/* Now Playing Badge (top-right) */}
        {isPlaying && (
          <motion.div
            className="absolute right-3 top-3 z-20 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/60 px-2.5 py-1 shadow-lg backdrop-blur-md"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AnimatedBars />
            <span className="text-[9px] font-bold uppercase tracking-widest text-white">
              Now Playing
            </span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
