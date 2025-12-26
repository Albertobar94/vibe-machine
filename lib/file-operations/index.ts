// File operations feature exports

// Types
export * from "./types";

// Machines (internal - only useOperationQueue hook is public API)
export type { OperationQueueContext, OperationQueueEvent } from "./machines/operationQueueMachine";
// OperationQueueMachineState is private - not exported
// createFileOperation is private - not exported
// operationQueueMachine is private - not exported

// Hooks
export { useOperationQueue } from "./hooks/useOperationQueue";

// Note: moveFile, moveToTrash, removeArtwork should be imported directly from @/lib/tauri
