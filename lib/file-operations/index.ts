// File operations feature exports

// Types
export * from "./types";

// Machines
export type {
  OperationQueueContext,
  OperationQueueEvent,
  OperationQueueMachineState,
} from "./machines/operationQueueMachine";
export { createFileOperation, operationQueueMachine } from "./machines/operationQueueMachine";

// Hooks
export { useOperationQueue } from "./hooks/useOperationQueue";

// API - Re-export from main lib/tauri.ts for convenience
export { batchMoveFiles, batchTrashFiles, moveFile, moveToTrash, removeArtwork } from "@/lib/tauri";
