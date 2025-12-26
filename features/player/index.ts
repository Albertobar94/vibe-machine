// Player feature exports

// Types
export * from "./controllers/types";
export * from "./types";

// Components
export { AnimatedBackground } from "./components/animated-background";
export { PlayerInterface } from "./components/player-interface";

// Hooks (re-exports for convenience)
export * from "./hooks";

// Internal components (not exported - used only within PlayerInterface):
// - KeyboardLegend
// - SeekableProgress
// - TrackDisplay
