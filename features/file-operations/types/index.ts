// File operations feature types

export type OperationType = "move" | "trash" | "edit" | "removeArtwork";

export interface FileOperation {
  id: string;
  type: OperationType;
  sourcePath: string;
  destPath?: string;
  timestamp: number;
}

export interface QueueItem {
  operation: FileOperation;
  status: "pending" | "processing" | "completed" | "failed";
  error?: string;
  retryCount: number;
}

export interface OperationQueueState {
  queue: QueueItem[];
  currentOperation: QueueItem | null;
  completed: QueueItem[];
  failed: QueueItem[];
}

export const MAX_RETRY_COUNT = 3;
export const UNDO_STACK_SIZE = 5;
