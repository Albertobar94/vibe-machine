import { useMachine } from "@xstate/react";
import { useCallback } from "react";
import {
  operationQueueMachine,
  createFileOperation,
} from "../machines/operationQueueMachine";
import { moveFile, moveToTrash, removeArtwork } from "../api/tauri";
import type { FileOperation, OperationType } from "../types";

export function useOperationQueue() {
  const [state, send] = useMachine(operationQueueMachine);

  // Derived state
  const isIdle = state.matches("idle");
  const isProcessing = state.matches("processing");
  const isFailed = state.matches({ processing: "failed" });
  const isUndoing = state.matches("undoing");
  const currentOperation = state.context.currentOperation;
  const queueLength = state.context.queue.length;
  const completedCount = state.context.completed.length;
  const failedCount = state.context.failed.length;
  const undoStackLength = state.context.undoStack.length;

  // Execute a file operation
  const executeOperation = useCallback(
    async (operation: FileOperation): Promise<void> => {
      switch (operation.type) {
        case "move":
          if (!operation.destPath) {
            throw new Error("Move operation requires destination");
          }
          await moveFile(operation.sourcePath, operation.destPath);
          break;

        case "trash":
          await moveToTrash(operation.sourcePath);
          break;

        case "removeArtwork":
          await removeArtwork(operation.sourcePath);
          break;

        default:
          throw new Error(`Unknown operation type: ${operation.type}`);
      }
    },
    []
  );

  // Enqueue a new operation
  const enqueue = useCallback(
    (type: OperationType, sourcePath: string, destPath?: string) => {
      const operation = createFileOperation(type, sourcePath, destPath);
      send({ type: "ENQUEUE", operation });
    },
    [send]
  );

  // Convenience methods for common operations
  const enqueueMoveFile = useCallback(
    (sourcePath: string, destination: string) => {
      enqueue("move", sourcePath, destination);
    },
    [enqueue]
  );

  const enqueueTrashFile = useCallback(
    (sourcePath: string) => {
      enqueue("trash", sourcePath);
    },
    [enqueue]
  );

  const enqueueRemoveArtwork = useCallback(
    (sourcePath: string) => {
      enqueue("removeArtwork", sourcePath);
    },
    [enqueue]
  );

  // Batch operations
  const enqueueBatchMove = useCallback(
    (files: Array<{ sourcePath: string; destination: string }>) => {
      files.forEach(({ sourcePath, destination }) => {
        enqueue("move", sourcePath, destination);
      });
    },
    [enqueue]
  );

  const enqueueBatchTrash = useCallback(
    (sourcePaths: string[]) => {
      sourcePaths.forEach((path) => {
        enqueue("trash", path);
      });
    },
    [enqueue]
  );

  // Queue controls
  const retry = useCallback(() => {
    send({ type: "RETRY" });
  }, [send]);

  const skipFailed = useCallback(() => {
    send({ type: "SKIP_FAILED" });
  }, [send]);

  const clearCompleted = useCallback(() => {
    send({ type: "CLEAR_COMPLETED" });
  }, [send]);

  const clearFailed = useCallback(() => {
    send({ type: "CLEAR_FAILED" });
  }, [send]);

  const clearAll = useCallback(() => {
    send({ type: "CLEAR_ALL" });
  }, [send]);

  // Undo functionality
  const undo = useCallback(() => {
    send({ type: "UNDO" });
  }, [send]);

  const canUndo = undoStackLength > 0;

  return {
    // State
    state,

    // Derived state
    isIdle,
    isProcessing,
    isFailed,
    isUndoing,
    currentOperation,
    queueLength,
    completedCount,
    failedCount,
    undoStackLength,
    canUndo,

    // Context
    queue: state.context.queue,
    completed: state.context.completed,
    failed: state.context.failed,
    undoStack: state.context.undoStack,
    error: state.context.error,

    // Actions
    enqueue,
    enqueueMoveFile,
    enqueueTrashFile,
    enqueueRemoveArtwork,
    enqueueBatchMove,
    enqueueBatchTrash,
    retry,
    skipFailed,
    clearCompleted,
    clearFailed,
    clearAll,
    undo,

    // Execute helper (for custom integrations)
    executeOperation,
  };
}
