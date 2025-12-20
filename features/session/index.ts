// Session feature exports

// Types
export * from "./types";

// Machines
export { appMachine } from "./machines/appMachine";
export type { AppContext, AppEvent, AppMachineState } from "./machines/appMachine";

// Hooks
export { useAppMachine } from "./hooks/useAppMachine";

// API
export {
  scanFolder,
  selectFolder,
  onScanProgress,
  markLiked,
  isLiked,
  getHistory,
  getHistoryStats,
  clearHistory,
  removeFromHistory,
} from "./api/tauri";
export type { HistoryEntry, HistoryStats } from "./api/tauri";

// Components
export { FolderSelector } from "./components/folder-selector";
export { SessionSummary } from "./components/session-summary";
export { StatsBar } from "./components/stats-bar";
