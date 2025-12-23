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

// API
export { batchMoveFiles, batchTrashFiles, moveFile, moveToTrash, removeArtwork } from "./api/tauri";
