import { describe, it, expect } from "vitest";
import { createActor } from "xstate";
import { operationQueueMachine } from "../operationQueueMachine";
import type { FileOperation } from "../../types";
import { UNDO_STACK_SIZE } from "../../types";

// Helper to create a test operation
function createTestOperation(
  id: string,
  type: FileOperation["type"] = "move"
): FileOperation {
  return {
    id,
    type,
    sourcePath: `/source/${id}.mp3`,
    destPath: `/dest/${id}.mp3`,
    timestamp: Date.now(),
  };
}

describe("operationQueueMachine", () => {
  describe("Initial State", () => {
    it("should start in idle state", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      expect(actor.getSnapshot().matches("idle")).toBe(true);
      expect(actor.getSnapshot().context.queue).toEqual([]);
      expect(actor.getSnapshot().context.currentOperation).toBeNull();
      expect(actor.getSnapshot().context.completed).toEqual([]);
      expect(actor.getSnapshot().context.failed).toEqual([]);
      expect(actor.getSnapshot().context.undoStack).toEqual([]);

      actor.stop();
    });
  });

  describe("Enqueueing Operations", () => {
    it("should enqueue and immediately start processing a single operation", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operation = createTestOperation("op1");
      actor.send({ type: "ENQUEUE", operation });

      // The machine immediately transitions to processing.executing
      // So the operation is dequeued from queue and set as currentOperation
      expect(actor.getSnapshot().matches({ processing: "executing" })).toBe(true);
      expect(actor.getSnapshot().context.currentOperation).not.toBeNull();
      expect(actor.getSnapshot().context.currentOperation?.operation).toEqual(operation);
      expect(actor.getSnapshot().context.queue).toHaveLength(0);

      actor.stop();
    });

    it("should enqueue multiple operations in batch and process first one", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operations = [
        createTestOperation("op1"),
        createTestOperation("op2"),
        createTestOperation("op3"),
      ];

      actor.send({ type: "BATCH_ENQUEUE", operations });

      // First operation is immediately dequeued and being executed
      expect(actor.getSnapshot().matches({ processing: "executing" })).toBe(true);
      expect(actor.getSnapshot().context.currentOperation?.operation.id).toBe("op1");
      // Remaining operations are in the queue
      expect(actor.getSnapshot().context.queue).toHaveLength(2);

      actor.stop();
    });

    it("should transition to processing when idle and operation enqueued", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operation = createTestOperation("op1");
      actor.send({ type: "ENQUEUE", operation });

      // Machine should be in processing state
      expect(actor.getSnapshot().matches("processing")).toBe(true);

      actor.stop();
    });
  });

  describe("Processing Operations", () => {
    it("should dequeue and set current operation when processing", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operation = createTestOperation("op1");
      actor.send({ type: "ENQUEUE", operation });

      // Should be in executing state with current operation set
      expect(actor.getSnapshot().matches({ processing: "executing" })).toBe(true);
      expect(actor.getSnapshot().context.currentOperation).not.toBeNull();
      expect(actor.getSnapshot().context.currentOperation?.operation).toEqual(operation);

      actor.stop();
    });

    it("should mark operation as completed on success", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operation = createTestOperation("op1");
      actor.send({ type: "ENQUEUE", operation });
      actor.send({ type: "OPERATION_SUCCESS" });

      expect(actor.getSnapshot().context.completed).toHaveLength(1);
      expect(actor.getSnapshot().context.currentOperation).toBeNull();
      // Should be back to idle since queue is empty
      expect(actor.getSnapshot().matches("idle")).toBe(true);

      actor.stop();
    });

    it("should add undoable operations to undo stack", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      // Move operation is undoable
      const operation = createTestOperation("op1", "move");
      actor.send({ type: "ENQUEUE", operation });
      actor.send({ type: "OPERATION_SUCCESS" });

      expect(actor.getSnapshot().context.undoStack).toHaveLength(1);

      actor.stop();
    });

    it("should not add non-undoable operations to undo stack", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      // removeArtwork is not undoable
      const operation = createTestOperation("op1", "removeArtwork");
      actor.send({ type: "ENQUEUE", operation });
      actor.send({ type: "OPERATION_SUCCESS" });

      expect(actor.getSnapshot().context.undoStack).toHaveLength(0);

      actor.stop();
    });

    it("should limit undo stack to UNDO_STACK_SIZE", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      // Add more operations than the undo stack size
      for (let i = 0; i < UNDO_STACK_SIZE + 3; i++) {
        const operation = createTestOperation(`op${i}`, "move");
        actor.send({ type: "ENQUEUE", operation });
        actor.send({ type: "OPERATION_SUCCESS" });
      }

      expect(actor.getSnapshot().context.undoStack).toHaveLength(UNDO_STACK_SIZE);

      actor.stop();
    });
  });

  describe("Error Handling", () => {
    it("should mark operation as failed and store error", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operation = createTestOperation("op1");
      actor.send({ type: "ENQUEUE", operation });
      actor.send({ type: "OPERATION_FAILURE", error: "File not found" });

      // Should be in failed state with current operation still set
      expect(actor.getSnapshot().matches({ processing: "failed" })).toBe(true);
      expect(actor.getSnapshot().context.currentOperation?.status).toBe("failed");
      expect(actor.getSnapshot().context.error).toBe("File not found");

      actor.stop();
    });

    it("should allow retry up to MAX_RETRY_COUNT times", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operation = createTestOperation("op1");
      actor.send({ type: "ENQUEUE", operation });

      // First failure
      actor.send({ type: "OPERATION_FAILURE", error: "Error 1" });

      // Should be in failed state
      expect(actor.getSnapshot().matches({ processing: "failed" })).toBe(true);

      // Retry should work
      actor.send({ type: "RETRY" });

      // Should be back in executing state with incremented retry count
      expect(actor.getSnapshot().matches({ processing: "executing" })).toBe(true);
      expect(actor.getSnapshot().context.currentOperation?.retryCount).toBe(1);

      actor.stop();
    });

    it("should allow skipping failed operations", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const op1 = createTestOperation("op1");
      const op2 = createTestOperation("op2");

      actor.send({ type: "BATCH_ENQUEUE", operations: [op1, op2] });
      actor.send({ type: "OPERATION_FAILURE", error: "Error" });
      actor.send({ type: "SKIP_FAILED" });

      // After skipping, op1 should be in failed, and we should be executing op2
      expect(actor.getSnapshot().context.failed).toHaveLength(1);
      expect(actor.getSnapshot().context.currentOperation?.operation.id).toBe("op2");

      actor.stop();
    });
  });

  describe("Undo Functionality", () => {
    it("should undo last operation", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operation = createTestOperation("op1", "move");
      actor.send({ type: "ENQUEUE", operation });
      actor.send({ type: "OPERATION_SUCCESS" });

      expect(actor.getSnapshot().context.undoStack).toHaveLength(1);
      expect(actor.getSnapshot().matches("idle")).toBe(true);

      actor.send({ type: "UNDO" });

      // Should transition to undoing state
      expect(actor.getSnapshot().matches("undoing")).toBe(true);

      actor.stop();
    });

    it("should not allow undo when undo stack is empty", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      // Try to undo when nothing to undo
      actor.send({ type: "UNDO" });

      // Should still be in idle state (guard prevents transition)
      expect(actor.getSnapshot().matches("idle")).toBe(true);

      actor.stop();
    });
  });

  describe("Clearing Operations", () => {
    it("should clear completed operations", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operation = createTestOperation("op1");
      actor.send({ type: "ENQUEUE", operation });
      actor.send({ type: "OPERATION_SUCCESS" });

      expect(actor.getSnapshot().context.completed).toHaveLength(1);

      actor.send({ type: "CLEAR_COMPLETED" });

      expect(actor.getSnapshot().context.completed).toEqual([]);

      actor.stop();
    });

    it("should clear failed operations", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operation = createTestOperation("op1");
      actor.send({ type: "ENQUEUE", operation });
      actor.send({ type: "OPERATION_FAILURE", error: "Error" });
      actor.send({ type: "SKIP_FAILED" });

      expect(actor.getSnapshot().context.failed).toHaveLength(1);

      actor.send({ type: "CLEAR_FAILED" });

      expect(actor.getSnapshot().context.failed).toEqual([]);

      actor.stop();
    });

    it("should clear all operations", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      // Add some operations
      actor.send({ type: "ENQUEUE", operation: createTestOperation("op1") });
      actor.send({ type: "OPERATION_SUCCESS" });
      actor.send({ type: "ENQUEUE", operation: createTestOperation("op2") });
      actor.send({ type: "OPERATION_FAILURE", error: "Error" });
      actor.send({ type: "SKIP_FAILED" });

      actor.send({ type: "CLEAR_ALL" });

      expect(actor.getSnapshot().context.queue).toEqual([]);
      expect(actor.getSnapshot().context.completed).toEqual([]);
      expect(actor.getSnapshot().context.failed).toEqual([]);
      expect(actor.getSnapshot().context.undoStack).toEqual([]);

      actor.stop();
    });
  });

  describe("Concurrent Operations", () => {
    it("should process operations sequentially", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      const operations = [
        createTestOperation("op1"),
        createTestOperation("op2"),
        createTestOperation("op3"),
      ];

      actor.send({ type: "BATCH_ENQUEUE", operations });

      // Process all
      actor.send({ type: "OPERATION_SUCCESS" });
      actor.send({ type: "OPERATION_SUCCESS" });
      actor.send({ type: "OPERATION_SUCCESS" });

      expect(actor.getSnapshot().context.completed).toHaveLength(3);
      expect(actor.getSnapshot().context.queue).toEqual([]);
      expect(actor.getSnapshot().matches("idle")).toBe(true);

      actor.stop();
    });

    it("should allow enqueueing while processing", () => {
      const actor = createActor(operationQueueMachine);
      actor.start();

      actor.send({ type: "ENQUEUE", operation: createTestOperation("op1") });

      // While first is processing, enqueue another
      actor.send({ type: "ENQUEUE", operation: createTestOperation("op2") });

      // op2 should be in the queue
      expect(actor.getSnapshot().context.queue.some((q) => q.operation.id === "op2")).toBe(true);

      // Complete first
      actor.send({ type: "OPERATION_SUCCESS" });

      // Now op2 should be processing
      expect(actor.getSnapshot().context.currentOperation?.operation.id).toBe("op2");

      actor.stop();
    });
  });
});
