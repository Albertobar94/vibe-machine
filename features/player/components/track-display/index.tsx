"use client";

import { motion } from "framer-motion";
import React from "react";

import { Card, CardContent } from "@/components/ui/card";
import type { TrackMetadata } from "@/lib/types";

import { useAudio, useSmartPlay } from "../../controllers";
import type { Decision } from "../player-interface";
import { ArtworkSection } from "./artwork-section";
import { SessionStatsHeader } from "./session-stats-header";
import { SmartPlayStatusBar } from "./smart-play-status-bar";
import { TrackControls } from "./track-controls";
import { TrackInfoSection } from "./track-info-section";

interface TrackDisplayProps {
  metadata: TrackMetadata;
  audioRef: React.RefObject<HTMLAudioElement>;
  onDecision: (decision: Decision) => void;
  hasDestination: boolean;
  hasEditFolder?: boolean;
  currentTrack?: number;
  totalTracks?: number;
  stats?: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  };
}

export function TrackDisplay({
  metadata,
  onDecision,
  hasDestination,
  hasEditFolder = false,
  currentTrack = 1,
  totalTracks = 1,
  stats = { total: 0, liked: 0, disliked: 0, skipped: 0 },
}: TrackDisplayProps) {
  // Use controller hooks
  const {
    isPlaying,
    isLoaded,
    currentTime,
    duration,
    artworkUrl,
    artworkLoading,
    togglePlayPause,
    seek,
  } = useAudio();

  const {
    active: smartPlayActive,
    currentSectionIndex,
    settings: smartPlaySettings,
    toggle: toggleSmartPlay,
    replay: replaySmartPlay,
  } = useSmartPlay();

  return (
    <Card className="overflow-hidden border bg-theme-card backdrop-blur-2xl border-theme">
      <CardContent className="p-0">
        {/* Session Stats Header */}
        <SessionStatsHeader currentTrack={currentTrack} totalTracks={totalTracks} stats={stats} />

        {/* Smart Play Status Bar */}
        <SmartPlayStatusBar
          active={smartPlayActive}
          currentSectionIndex={currentSectionIndex}
          settings={smartPlaySettings}
        />

        <div className="flex h-full flex-col lg:flex-row">
          {/* Artwork Section */}
          <ArtworkSection
            artworkUrl={artworkUrl}
            artworkLoading={artworkLoading}
            isPlaying={isPlaying}
            title={metadata.title || "Unknown Title"}
            onTogglePlayPause={togglePlayPause}
          />

          {/* Info Section */}
          <TrackInfoSection
            metadata={metadata}
            duration={duration}
            currentTime={currentTime}
            isPlaying={isPlaying}
            isLoaded={isLoaded}
            onSeek={seek}
          />
        </div>

        {/* Control Buttons Row */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="border-t border-theme-light px-4 pb-3 lg:px-6 lg:pb-4"
        >
          <TrackControls
            onDecision={onDecision}
            onReplay={replaySmartPlay}
            onSmartPlayToggle={toggleSmartPlay}
            hasDestination={hasDestination}
            hasEditFolder={hasEditFolder}
            smartPlayActive={smartPlayActive}
          />
        </motion.div>
      </CardContent>
    </Card>
  );
}

// Re-export sub-components for direct imports if needed
export { ArtworkSection } from "./artwork-section";
export { BitrateQualityBadge, MetadataBadge } from "./metadata-badge";
export { SessionStatsHeader } from "./session-stats-header";
export { SmartPlayStatusBar } from "./smart-play-status-bar";
export { TrackControls } from "./track-controls";
export { TrackInfoSection } from "./track-info-section";
