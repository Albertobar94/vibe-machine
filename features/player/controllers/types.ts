import type { RefObject } from "react";

import type { SmartPlaySettings } from "@/lib/store";
import type { SessionMode, TrackMetadata } from "@/lib/types";

import type { Decision } from "../components/player-interface";

// ========== TrackController Types ==========

export interface TrackState {
  tracks: string[];
  trackIds: string[];
  currentIndex: number;
  currentMetadata: TrackMetadata | null;
  loading: boolean;
  error: string | null;
  alreadyProcessed: number;
}

export interface TrackActions {
  goToNext: () => void;
  goToPrevious: () => void;
  setCurrentIndex: (index: number) => void;
  setError: (error: string | null) => void;
}

export interface TrackContextValue extends TrackState, TrackActions {
  currentTrack: string | null;
  currentTrackId: string | null;
  hasNextTrack: boolean;
  hasPreviousTrack: boolean;
  totalTracks: number;
  trackNumber: number; // 1-indexed for display
  // Genre editing
  pendingGenre: string | null;
  setPendingGenre: (genre: string | null) => void;
}

// ========== AudioController Types ==========

export interface AudioState {
  isPlaying: boolean;
  isLoaded: boolean;
  currentTime: number;
  duration: number;
  artworkUrl: string | null;
  artworkLoading: boolean;
  trackId: string | null;
}

export interface AudioActions {
  play: () => Promise<void>;
  pause: () => void;
  togglePlayPause: () => void;
  seek: (time: number) => void;
  loadTrackAssets: (trackId: string, metadata: TrackMetadata) => Promise<void>;
  reset: () => void;
  clearArtwork: () => void;
}

export interface AudioContextValue extends AudioState, AudioActions {
  audioRef: RefObject<HTMLAudioElement>;
}

// ========== SmartPlayController Types ==========

export interface SmartPlayState {
  active: boolean;
  currentSectionIndex: number;
  totalSections: number;
  isSeeking: boolean;
}

export interface SmartPlayActions {
  start: () => void;
  stop: () => void;
  toggle: () => void;
  nextSection: () => void;
  previousSection: () => void;
  replay: () => void;
}

export interface SmartPlayContextValue extends SmartPlayState, SmartPlayActions {
  settings: SmartPlaySettings;
}

// ========== DecisionController Types ==========

export interface DecisionState {
  isProcessing: boolean;
  lastDecision: Decision | null;
}

export interface DecisionActions {
  handleDecision: (decision: Decision) => Promise<void>;
  handleReplay: () => void;
}

export interface DecisionContextValue extends DecisionState, DecisionActions {}

// ========== Session Stats (passed from parent) ==========

export interface SessionStats {
  total: number;
  liked: number;
  disliked: number;
  skipped: number;
  edited: number;
}

// ========== PlayerController Props ==========

export interface PlayerControllerProps {
  sourcePath: string;
  destinationPath: string;
  tracks: string[];
  trackIds: string[];
  alreadyProcessed: number;
  onTrackDecided: (
    decision: "like" | "dislike" | "skip" | "edit",
    hasArtwork?: boolean,
    inPlace?: boolean
  ) => void;
  onSessionEnd: (stats: {
    total: number;
    liked: number;
    disliked: number;
    skipped: number;
  }) => void;
  sessionStats: SessionStats;
  sessionMode: SessionMode;
  children: React.ReactNode;
}
