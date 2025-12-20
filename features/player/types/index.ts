// Player feature types

export interface TrackMetadata {
  filepath: string;
  artist?: string;
  title?: string;
  album?: string;
  genre?: string;
  key?: string;
  bpm?: string;
  duration: number;
  fileSize: number;
  fileType: string;
  hasArtwork: boolean;
}

export type Decision = "like" | "edit" | "dislike" | "skip" | "quit";

// Smart Play types
export interface SmartPlayPreset {
  id: string;
  name: string;
  description?: string;
  duration: number; // Seconds per section
  timestamps: number[]; // Seek positions in seconds
  genre?: string; // Optional genre tag for auto-matching
  isBuiltIn: boolean;
  icon?: string;
}

export interface SmartPlaySettings {
  enabled: boolean;
  activePresetId: string;
  presets: SmartPlayPreset[];
}

export interface SmartPlayState {
  settings: SmartPlaySettings;
  activePreset: SmartPlayPreset;
  currentSectionIndex: number;
  sectionStartTime: number;
}

// Built-in presets
export const BUILT_IN_PRESETS: SmartPlayPreset[] = [
  {
    id: "standard",
    name: "Standard",
    description: "General use, 4-5 min tracks",
    duration: 8,
    timestamps: [45, 90, 180, 270],
    isBuiltIn: true,
  },
  {
    id: "quick-scan",
    name: "Quick Scan",
    description: "Fast review, shorter tracks",
    duration: 5,
    timestamps: [30, 60, 120, 180],
    isBuiltIn: true,
  },
  {
    id: "deep-listen",
    name: "Deep Listen",
    description: "Long tracks, detailed review",
    duration: 12,
    timestamps: [60, 120, 180, 240, 300],
    isBuiltIn: true,
  },
  {
    id: "intro-drop",
    name: "Intro/Drop",
    description: "EDM, build-up focused",
    duration: 10,
    timestamps: [0, 60, 90],
    isBuiltIn: true,
  },
  {
    id: "hip-hop",
    name: "Hip-Hop",
    description: "Earlier timestamps for verses",
    duration: 8,
    timestamps: [15, 45, 90, 150],
    isBuiltIn: true,
  },
  {
    id: "extended-mix",
    name: "Extended Mix",
    description: "6+ minute tracks",
    duration: 8,
    timestamps: [60, 150, 240, 330, 420],
    isBuiltIn: true,
  },
];

export const DEFAULT_SMART_PLAY_SETTINGS: SmartPlaySettings = {
  enabled: true,
  activePresetId: "standard",
  presets: BUILT_IN_PRESETS,
};
