// Session feature exports

// Types
export * from "./types";

// Machines
export type { AppContext, AppEvent, AppMachineState } from "./machines/appMachine";
export { appMachine } from "./machines/appMachine";

// Hooks
export { useAppMachine } from "./hooks/useAppMachine";

// API
export type { HistoryEntry, HistoryStats } from "./api/tauri";
export {
  clearHistory,
  getHistory,
  getHistoryStats,
  isLiked,
  markLiked,
  onScanProgress,
  removeFromHistory,
  scanFolder,
  selectFolder,
} from "./api/tauri";

// Components
export { FolderSelector } from "./components/folder-selector";
export { SessionSummary } from "./components/session-summary";
export { StatsBar } from "./components/stats-bar";
