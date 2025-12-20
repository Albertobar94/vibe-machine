// File operations feature exports

// Types
export * from "./types";

// Machines
export { operationQueueMachine, createFileOperation } from "./machines/operationQueueMachine";
export type {
  OperationQueueContext,
  OperationQueueEvent,
  OperationQueueMachineState,
} from "./machines/operationQueueMachine";

// Hooks
export { useOperationQueue } from "./hooks/useOperationQueue";

// API
export {
  moveFile,
  moveToTrash,
  removeArtwork,
  batchMoveFiles,
  batchTrashFiles,
  undoMove,
} from "./api/tauri";

// Components
export { OperationQueueIndicator } from "./components/operation-queue-indicator";
