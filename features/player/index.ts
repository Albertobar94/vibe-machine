// Player feature exports

// Types
export * from "./types";

// Machines
export type { AudioContext, AudioEvent, AudioMachineState } from "./machines/audioMachine";
export { audioMachine } from "./machines/audioMachine";

// API
export { getArtwork, getTrackMetadata, isLiked, markLiked } from "./api/tauri";

// Components
export { AnimatedBackground } from "./components/animated-background";
export { ControlButtons } from "./components/control-buttons";
export { KeyboardLegend } from "./components/keyboard-legend";
export { PlayerInterface } from "./components/player-interface";
export { SeekableProgress } from "./components/seekable-progress";
export { TrackDisplay } from "./components/track-display";
