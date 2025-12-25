/**
 * Integration tests for XState File Operations Queue
 *
 * These tests verify that the XState machine actually executes file operations
 * by using the machine with mocked Tauri API calls.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createActor, waitFor } from "xstate";

import * as tauriApi from "@/lib/tauri";

import { operationQueueMachine } from "../machines/operationQueueMachine";

// Mock the Tauri API
vi.mock("@/lib/tauri", () => ({
  moveFile: vi.fn(),
  moveToTrash: vi.fn(),
  removeArtwork: vi.fn(),
}));

describe("XState File Operations Queue - Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Move File Operations", () => {
    it("should execute moveFile when operation is enqueued", async () => {
      const moveFileMock = vi.mocked(tauriApi.moveFile);
      moveFileMock.mockResolvedValue(true);

      const actor = createActor(operationQueueMachine);
      actor.start();

      // Enqueue a move operation
      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "test-move-1",
          type: "move",
          sourcePath: "/source/track.mp3",
          destPath: "/dest/track.mp3",
          timestamp: Date.now(),
        },
      });

      // Wait for the operation to complete
      await waitFor(actor, (state) => state.matches("idle"), { timeout: 1000 });

      // Verify moveFile was called with correct parameters (including removeArtwork: false)
      expect(moveFileMock).toHaveBeenCalledWith("/source/track.mp3", "/dest/track.mp3", false);
      expect(moveFileMock).toHaveBeenCalledTimes(1);

      // Verify operation is in completed list
      const snapshot = actor.getSnapshot();
      expect(snapshot.context.completed).toHaveLength(1);
      expect(snapshot.context.completed[0].operation.type).toBe("move");
      expect(snapshot.context.failed).toHaveLength(0);

      actor.stop();
    });

    it("should process multiple move operations sequentially", async () => {
      const moveFileMock = vi.mocked(tauriApi.moveFile);
      moveFileMock.mockResolvedValue(true);

      const actor = createActor(operationQueueMachine);
      actor.start();

      // Enqueue multiple operations
      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "test-1",
          type: "move",
          sourcePath: "/source/track1.mp3",
          destPath: "/dest/track1.mp3",
          timestamp: Date.now(),
        },
      });

      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "test-2",
          type: "move",
          sourcePath: "/source/track2.mp3",
          destPath: "/dest/track2.mp3",
          timestamp: Date.now(),
        },
      });

      // Wait for all operations to complete
      await waitFor(actor, (state) => state.matches("idle"), { timeout: 2000 });

      // Verify both operations executed (with removeArtwork: false)
      expect(moveFileMock).toHaveBeenCalledTimes(2);
      expect(moveFileMock).toHaveBeenNthCalledWith(
        1,
        "/source/track1.mp3",
        "/dest/track1.mp3",
        false
      );
      expect(moveFileMock).toHaveBeenNthCalledWith(
        2,
        "/source/track2.mp3",
        "/dest/track2.mp3",
        false
      );

      // Verify both completed
      const snapshot = actor.getSnapshot();
      expect(snapshot.context.completed).toHaveLength(2);
      expect(snapshot.context.failed).toHaveLength(0);

      actor.stop();
    });
  });

  describe("Trash File Operations", () => {
    it("should execute moveToTrash when trash operation is enqueued", async () => {
      const moveToTrashMock = vi.mocked(tauriApi.moveToTrash);
      moveToTrashMock.mockResolvedValue(true);

      const actor = createActor(operationQueueMachine);
      actor.start();

      // Enqueue a trash operation
      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "test-trash-1",
          type: "trash",
          sourcePath: "/source/bad-track.mp3",
          timestamp: Date.now(),
        },
      });

      // Wait for completion
      await waitFor(actor, (state) => state.matches("idle"), { timeout: 1000 });

      // Verify moveToTrash was called with generated trashPath
      expect(moveToTrashMock).toHaveBeenCalledWith(
        "/source/bad-track.mp3",
        "/source/.vibe_machine_trash"
      );
      expect(moveToTrashMock).toHaveBeenCalledTimes(1);

      // Verify operation completed
      const snapshot = actor.getSnapshot();
      expect(snapshot.context.completed).toHaveLength(1);
      expect(snapshot.context.completed[0].operation.type).toBe("trash");

      actor.stop();
    });
  });

  describe("Remove Artwork Operations", () => {
    it("should execute removeArtwork when operation is enqueued", async () => {
      const removeArtworkMock = vi.mocked(tauriApi.removeArtwork);
      removeArtworkMock.mockResolvedValue(true);

      const actor = createActor(operationQueueMachine);
      actor.start();

      // Enqueue a removeArtwork operation
      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "test-remove-artwork-1",
          type: "removeArtwork",
          sourcePath: "/source/track-with-art.mp3",
          timestamp: Date.now(),
        },
      });

      // Wait for completion
      await waitFor(actor, (state) => state.matches("idle"), { timeout: 1000 });

      // Verify removeArtwork was called
      expect(removeArtworkMock).toHaveBeenCalledWith("/source/track-with-art.mp3");
      expect(removeArtworkMock).toHaveBeenCalledTimes(1);

      // Verify operation completed
      const snapshot = actor.getSnapshot();
      expect(snapshot.context.completed).toHaveLength(1);
      expect(snapshot.context.completed[0].operation.type).toBe("removeArtwork");

      actor.stop();
    });
  });

  describe("Error Handling", () => {
    it("should handle operation failures and move to failed list", async () => {
      const moveFileMock = vi.mocked(tauriApi.moveFile);
      moveFileMock.mockRejectedValue(new Error("File not found"));

      const actor = createActor(operationQueueMachine);
      actor.start();

      // Enqueue an operation that will fail
      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "test-fail-1",
          type: "move",
          sourcePath: "/nonexistent/track.mp3",
          destPath: "/dest/track.mp3",
          timestamp: Date.now(),
        },
      });

      // Wait for the machine to handle the failure
      await waitFor(actor, (state) => state.matches({ processing: "failed" }), { timeout: 1000 });

      // Verify error state
      const snapshot = actor.getSnapshot();
      expect(snapshot.context.error).toBe("File not found");
      expect(snapshot.context.currentOperation?.status).toBe("failed");

      actor.stop();
    });

    it("should skip failed operation and continue processing queue", async () => {
      const moveFileMock = vi.mocked(tauriApi.moveFile);
      // First call fails, second succeeds
      moveFileMock.mockRejectedValueOnce(new Error("File not found"));
      moveFileMock.mockResolvedValueOnce(true);

      const actor = createActor(operationQueueMachine);
      actor.start();

      // Enqueue two operations
      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "test-fail",
          type: "move",
          sourcePath: "/bad/track.mp3",
          destPath: "/dest/track.mp3",
          timestamp: Date.now(),
        },
      });

      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "test-success",
          type: "move",
          sourcePath: "/good/track.mp3",
          destPath: "/dest/track.mp3",
          timestamp: Date.now(),
        },
      });

      // Wait for first operation to fail
      await waitFor(actor, (state) => state.matches({ processing: "failed" }), { timeout: 1000 });

      // Skip the failed operation
      actor.send({ type: "SKIP_FAILED" });

      // Wait for second operation to complete
      await waitFor(actor, (state) => state.matches("idle"), { timeout: 1000 });

      // Verify results
      const snapshot = actor.getSnapshot();
      expect(snapshot.context.completed).toHaveLength(1);
      expect(snapshot.context.failed).toHaveLength(1);
      expect(snapshot.context.failed[0].operation.id).toBe("test-fail");
      expect(snapshot.context.completed[0].operation.id).toBe("test-success");

      actor.stop();
    });
  });

  describe("Mixed Operations", () => {
    it("should handle move, trash, and removeArtwork operations in sequence", async () => {
      const moveFileMock = vi.mocked(tauriApi.moveFile);
      const moveToTrashMock = vi.mocked(tauriApi.moveToTrash);
      const removeArtworkMock = vi.mocked(tauriApi.removeArtwork);

      moveFileMock.mockResolvedValue(true);
      moveToTrashMock.mockResolvedValue(true);
      removeArtworkMock.mockResolvedValue(true);

      const actor = createActor(operationQueueMachine);
      actor.start();

      // Enqueue different types of operations
      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "op-move",
          type: "move",
          sourcePath: "/source/liked.mp3",
          destPath: "/liked/liked.mp3",
          timestamp: Date.now(),
        },
      });

      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "op-trash",
          type: "trash",
          sourcePath: "/source/bad.mp3",
          timestamp: Date.now(),
        },
      });

      actor.send({
        type: "ENQUEUE",
        operation: {
          id: "op-artwork",
          type: "removeArtwork",
          sourcePath: "/source/no-art.mp3",
          timestamp: Date.now(),
        },
      });

      // Wait for all to complete
      await waitFor(actor, (state) => state.matches("idle"), { timeout: 2000 });

      // Verify all operations executed
      expect(moveFileMock).toHaveBeenCalledTimes(1);
      expect(moveToTrashMock).toHaveBeenCalledTimes(1);
      expect(removeArtworkMock).toHaveBeenCalledTimes(1);

      // Verify all completed
      const snapshot = actor.getSnapshot();
      expect(snapshot.context.completed).toHaveLength(3);
      expect(snapshot.context.failed).toHaveLength(0);

      actor.stop();
    });
  });
});
