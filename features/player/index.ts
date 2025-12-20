// Player feature exports

// Types
export * from "./types";

// Machines
export { audioMachine } from "./machines/audioMachine";
export type { AudioContext, AudioEvent, AudioMachineState } from "./machines/audioMachine";

export { playerMachine } from "./machines/playerMachine";
export type { PlayerContext, PlayerEvent, PlayerMachineState } from "./machines/playerMachine";

// Hooks
export { usePlayerMachine } from "./hooks/usePlayerMachine";

// API
export { getTrackMetadata, getArtwork, isLiked, markLiked } from "./api/tauri";

// Components
export { PlayerInterface } from "./components/player-interface";
export { TrackDisplay } from "./components/track-display";
export { ControlButtons } from "./components/control-buttons";
export { CuePointsBar } from "./components/cue-points";
export { SeekableProgress } from "./components/seekable-progress";
export { AnimatedBackground } from "./components/animated-background";
export { KeyboardLegend } from "./components/keyboard-legend";
