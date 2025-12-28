// Session feature exports

// Types
export * from "./types";

// Machines (appMachine is internal - only useAppMachine hook is public API)
export type { AppContext, AppEvent, SessionMode } from "./machines/appMachine";
// AppMachineState is private - not exported

// Hooks
export { useAppMachine } from "./hooks/useAppMachine";

// Components
export { FolderSelector } from "./components/folder-selector";
export { ScanningProgress } from "./components/scanning-progress";
export { SessionSummary } from "./components/session-summary";
