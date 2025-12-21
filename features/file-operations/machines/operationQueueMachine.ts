import { assign, setup } from "xstate";
import type {
  FileOperation,
  QueueItem,
  OperationType,
} from "../types";
import { MAX_RETRY_COUNT } from "../types";

// Context
export interface OperationQueueContext {
  queue: QueueItem[];
  currentOperation: QueueItem | null;
  completed: QueueItem[];
  failed: QueueItem[];
  error: string | null;
}

// Events
export type OperationQueueEvent =
  | { type: "ENQUEUE"; operation: FileOperation }
  | { type: "BATCH_ENQUEUE"; operations: FileOperation[] }
  | { type: "PROCESS_NEXT" }
  | { type: "OPERATION_SUCCESS" }
  | { type: "OPERATION_FAILURE"; error: string }
  | { type: "RETRY" }
  | { type: "SKIP_FAILED" }
  | { type: "CLEAR_COMPLETED" }
  | { type: "CLEAR_FAILED" }
  | { type: "CLEAR_ALL" };

const initialContext: OperationQueueContext = {
  queue: [],
  currentOperation: null,
  completed: [],
  failed: [],
  error: null,
};

// Helper to create a queue item from an operation
function createQueueItem(operation: FileOperation): QueueItem {
  return {
    operation,
    status: "pending",
    retryCount: 0,
  };
}

export const operationQueueMachine = setup({
  types: {
    context: {} as OperationQueueContext,
    events: {} as OperationQueueEvent,
  },
  guards: {
    hasQueuedItems: ({ context }) => context.queue.length > 0,
    canRetry: ({ context }) =>
      context.currentOperation !== null &&
      context.currentOperation.retryCount < MAX_RETRY_COUNT,
  },
  actions: {
    enqueueOperation: assign({
      queue: ({ context, event }) => {
        if (event.type === "ENQUEUE") {
          return [...context.queue, createQueueItem(event.operation)];
        }
        return context.queue;
      },
    }),
    batchEnqueue: assign({
      queue: ({ context, event }) => {
        if (event.type === "BATCH_ENQUEUE") {
          const newItems = event.operations.map(createQueueItem);
          return [...context.queue, ...newItems];
        }
        return context.queue;
      },
    }),
    dequeueNext: assign({
      currentOperation: ({ context }) => {
        const next = context.queue[0];
        if (!next) return null;
        return { ...next, status: "processing" as const };
      },
      queue: ({ context }) => context.queue.slice(1),
    }),
    markSuccess: assign({
      completed: ({ context }) => {
        if (!context.currentOperation) return context.completed;
        return [
          ...context.completed,
          { ...context.currentOperation, status: "completed" as const },
        ];
      },
      currentOperation: () => null,
      error: () => null,
    }),
    markFailure: assign({
      currentOperation: ({ context, event }) => {
        if (!context.currentOperation) return null;
        if (event.type !== "OPERATION_FAILURE") return context.currentOperation;
        return {
          ...context.currentOperation,
          status: "failed" as const,
          error: event.error,
        };
      },
      error: ({ event }) => {
        if (event.type === "OPERATION_FAILURE") return event.error;
        return null;
      },
    }),
    incrementRetry: assign({
      currentOperation: ({ context }) => {
        if (!context.currentOperation) return null;
        return {
          ...context.currentOperation,
          retryCount: context.currentOperation.retryCount + 1,
          status: "processing" as const,
        };
      },
      error: () => null,
    }),
    moveToFailed: assign({
      failed: ({ context }) => {
        if (!context.currentOperation) return context.failed;
        return [...context.failed, context.currentOperation];
      },
      currentOperation: () => null,
      error: () => null,
    }),
    skipFailed: assign({
      failed: ({ context }) => {
        if (!context.currentOperation) return context.failed;
        return [
          ...context.failed,
          { ...context.currentOperation, status: "failed" as const },
        ];
      },
      currentOperation: () => null,
      error: () => null,
    }),
    clearCompleted: assign({
      completed: () => [],
    }),
    clearFailed: assign({
      failed: () => [],
    }),
    clearAll: assign({
      queue: () => [],
      currentOperation: () => null,
      completed: () => [],
      failed: () => [],
      error: () => null,
    }),
  },
}).createMachine({
  id: "operationQueue",
  initial: "idle",
  context: initialContext,
  states: {
    idle: {
      on: {
        ENQUEUE: {
          target: "processing",
          actions: "enqueueOperation",
        },
        BATCH_ENQUEUE: {
          target: "processing",
          actions: "batchEnqueue",
        },
        CLEAR_COMPLETED: {
          actions: "clearCompleted",
        },
        CLEAR_FAILED: {
          actions: "clearFailed",
        },
        CLEAR_ALL: {
          actions: "clearAll",
        },
      },
    },

    processing: {
      initial: "dequeuing",
      states: {
        dequeuing: {
          always: [
            {
              target: "executing",
              guard: "hasQueuedItems",
              actions: "dequeueNext",
            },
            {
              target: "#operationQueue.idle",
            },
          ],
        },

        executing: {
          on: {
            OPERATION_SUCCESS: {
              target: "success",
              actions: "markSuccess",
            },
            OPERATION_FAILURE: {
              target: "failed",
              actions: "markFailure",
            },
            // Allow enqueuing more operations while processing
            ENQUEUE: {
              actions: "enqueueOperation",
            },
            BATCH_ENQUEUE: {
              actions: "batchEnqueue",
            },
          },
        },

        success: {
          always: {
            target: "dequeuing",
          },
        },

        failed: {
          on: {
            RETRY: [
              {
                target: "executing",
                guard: "canRetry",
                actions: "incrementRetry",
              },
              {
                target: "dequeuing",
                actions: "moveToFailed",
              },
            ],
            SKIP_FAILED: {
              target: "dequeuing",
              actions: "skipFailed",
            },
            // Allow enqueuing while in failed state
            ENQUEUE: {
              actions: "enqueueOperation",
            },
            BATCH_ENQUEUE: {
              actions: "batchEnqueue",
            },
          },
        },
      },
    },
  },
});

export type OperationQueueMachineState = typeof operationQueueMachine;

// Helper function to create file operations
export function createFileOperation(
  type: OperationType,
  sourcePath: string,
  destPath?: string
): FileOperation {
  return {
    id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    type,
    sourcePath,
    destPath,
    timestamp: Date.now(),
  };
}
