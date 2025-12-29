"use client";

import React from "react";

import type { TrackMetadata } from "@/lib/types";

import { useAudio, useSmartPlay } from "../../controllers";
import type { Decision } from "../player-interface";
import { ArtworkSection } from "./artwork-section";
import { SessionStatsHeader } from "./session-stats-header";
import { SmartPlayStatusBar } from "./smart-play-status-bar";
import { TrackInfoSection } from "./track-info-section";

interface TrackDisplayProps {
  metadata: TrackMetadata;
  audioRef: React.RefObject<HTMLAudioElement>;
  onDecision: (decision: Decision) => void;
  hasDestination: boolean;
  currentTrack?: number;
  totalTracks?: number;
  stats?: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  };
  // Genre editing props
  pendingGenre: string | null;
  onGenreChange: (genre: string | null) => void;
  genreEditorOpen: boolean;
  onOpenGenreEditor: () => void;
  onCloseGenreEditor: () => void;
}

export function TrackDisplay({
  metadata,
  onDecision,
  hasDestination,
  currentTrack = 1,
  totalTracks = 1,
  stats = { total: 0, liked: 0, disliked: 0, skipped: 0 },
  pendingGenre,
  onGenreChange,
  genreEditorOpen,
  onOpenGenreEditor,
  onCloseGenreEditor,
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
    clearArtwork,
  } = useAudio();

  const {
    active: smartPlayActive,
    currentSectionIndex,
    settings: smartPlaySettings,
  } = useSmartPlay();

  return (
    <div className="relative flex h-full min-h-[600px] flex-col overflow-hidden">
      {/* Ambient Background Glow */}
      <div className="pointer-events-none absolute right-0 top-0 h-[400px] w-[400px] rounded-full bg-[rgb(var(--theme-primary-rgb)_/_0.05)] blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-[300px] w-[300px] rounded-full bg-purple-500/5 blur-[100px]" />

      {/* Session Stats Header */}
      <SessionStatsHeader currentTrack={currentTrack} totalTracks={totalTracks} stats={stats} />

      {/* Smart Play Status Bar */}
      <SmartPlayStatusBar
        active={smartPlayActive}
        currentSectionIndex={currentSectionIndex}
        settings={smartPlaySettings}
      />

      <div className="relative z-10 flex flex-1 flex-col lg:flex-row">
        {/* Artwork Section */}
        <ArtworkSection
          artworkUrl={artworkUrl}
          artworkLoading={artworkLoading}
          isPlaying={isPlaying}
          title={metadata.title || "Unknown Title"}
          trackPath={metadata.filepath}
          onArtworkRemoved={clearArtwork}
          smartPlayActive={smartPlayActive}
        />

        {/* Info Section with Controls */}
        <TrackInfoSection
          metadata={metadata}
          duration={duration}
          currentTime={currentTime}
          isPlaying={isPlaying}
          isLoaded={isLoaded}
          onSeek={seek}
          onDecision={onDecision}
          onTogglePlayPause={togglePlayPause}
          hasDestination={hasDestination}
          pendingGenre={pendingGenre}
          onGenreChange={(genre) => onGenreChange(genre)}
          genreEditorOpen={genreEditorOpen}
          onOpenGenreEditor={onOpenGenreEditor}
          onCloseGenreEditor={onCloseGenreEditor}
        />
      </div>
    </div>
  );
}
