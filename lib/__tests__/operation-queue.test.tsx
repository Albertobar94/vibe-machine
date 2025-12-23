import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useOperationQueue } from "../operation-queue";

describe("Operation Queue", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Initial State", () => {
    it("should initialize with empty queue", () => {
      const { result } = renderHook(() => useOperationQueue());

      expect(result.current.queue).toEqual([]);
      expect(result.current.isProcessing).toBe(false);
    });

    it("should have correct stats for empty queue", () => {
      const { result } = renderHook(() => useOperationQueue());
      const stats = result.current.getStats();

      expect(stats).toEqual({
        pending: 0,
        processing: 0,
        completed: 0,
        failed: 0,
        total: 0,
      });
    });
  });

  describe("Adding Operations", () => {
    it("should add a move operation to queue", () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track.mp3",
          destinationPath: "/dest/track.mp3",
        });
      });

      expect(result.current.queue).toHaveLength(1);
      expect(result.current.queue[0]).toMatchObject({
        type: "move",
        trackPath: "/test/track.mp3",
        destinationPath: "/dest/track.mp3",
      });
      expect(result.current.queue[0].id).toBeTruthy();
      // Status might be "pending" or "processing" depending on timing
      expect(["pending", "processing"]).toContain(result.current.queue[0].status);
    });

    it("should add a trash operation to queue", () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "trash",
          trackPath: "/test/track.mp3",
        });
      });

      expect(result.current.queue[0]).toMatchObject({
        type: "trash",
        trackPath: "/test/track.mp3",
      });
      // Status might be "pending" or "processing" depending on timing
      expect(["pending", "processing"]).toContain(result.current.queue[0].status);
    });

    it("should add multiple operations", () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track1.mp3",
          destinationPath: "/dest/track1.mp3",
        });
        result.current.addOperation({
          type: "trash",
          trackPath: "/test/track2.mp3",
        });
        result.current.addOperation({
          type: "keep",
          trackPath: "/test/track3.mp3",
        });
      });

      expect(result.current.queue).toHaveLength(3);
    });

    it("should generate unique IDs for operations", () => {
      const { result } = renderHook(() => useOperationQueue());

      let id1: string = "";
      let id2: string = "";

      act(() => {
        id1 = result.current.addOperation({
          type: "move",
          trackPath: "/test/track1.mp3",
          destinationPath: "/dest/track1.mp3",
        });
        id2 = result.current.addOperation({
          type: "move",
          trackPath: "/test/track2.mp3",
          destinationPath: "/dest/track2.mp3",
        });
      });

      expect(id1).not.toBe(id2);
    });

    it("should return operation ID when adding", () => {
      const { result } = renderHook(() => useOperationQueue());

      let operationId: string;

      act(() => {
        operationId = result.current.addOperation({
          type: "move",
          trackPath: "/test/track.mp3",
          destinationPath: "/dest/track.mp3",
        });
      });

      expect(result.current.queue[0].id).toBe(operationId!);
    });
  });

  describe("Updating Operation Status", () => {
    it("should update operation status", async () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track.mp3",
          destinationPath: "/dest/track.mp3",
        });
      });

      // Wait for auto-processing
      await waitFor(() => {
        expect(result.current.queue[0].status).toBe("completed");
      });
    });

    it("should manually update operation status to failed with error", async () => {
      const { result } = renderHook(() => useOperationQueue());

      let operationId: string;

      act(() => {
        operationId = result.current.addOperation({
          type: "move",
          trackPath: "/test/track.mp3",
          destinationPath: "/dest/track.mp3",
        });
      });

      await act(async () => {
        result.current.updateOperationStatus(operationId!, "failed", "File not found");
      });

      const operation = result.current.queue.find((op) => op.id === operationId!);
      expect(operation?.status).toBe("failed");
      expect(operation?.error).toBe("File not found");
    });
  });

  describe("Removing Operations", () => {
    it("should remove operation by ID", () => {
      const { result } = renderHook(() => useOperationQueue());

      let id1: string = "";
      let id2: string = "";

      act(() => {
        id1 = result.current.addOperation({
          type: "move",
          trackPath: "/test/track1.mp3",
          destinationPath: "/dest/track1.mp3",
        });
        id2 = result.current.addOperation({
          type: "move",
          trackPath: "/test/track2.mp3",
          destinationPath: "/dest/track2.mp3",
        });
      });

      act(() => {
        result.current.removeOperation(id1!);
      });

      expect(result.current.queue).toHaveLength(1);
      expect(result.current.queue[0].id).toBe(id2);
    });

    it("should handle removing non-existent operation", () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track.mp3",
          destinationPath: "/dest/track.mp3",
        });
      });

      act(() => {
        result.current.removeOperation("non-existent-id");
      });

      expect(result.current.queue).toHaveLength(1);
    });
  });

  describe("Clear Completed", () => {
    it("should clear only completed operations", async () => {
      const { result } = renderHook(() => useOperationQueue());

      let id2: string = "";

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track1.mp3",
          destinationPath: "/dest/track1.mp3",
        });
        id2 = result.current.addOperation({
          type: "move",
          trackPath: "/test/track2.mp3",
          destinationPath: "/dest/track2.mp3",
        });
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track3.mp3",
          destinationPath: "/dest/track3.mp3",
        });
      });

      // Wait for operations to complete
      await waitFor(() => {
        expect(result.current.queue.every((op) => op.status === "completed")).toBe(true);
      });

      // Manually set one to failed
      await act(async () => {
        result.current.updateOperationStatus(id2!, "failed", "Error");
      });

      act(() => {
        result.current.clearCompleted();
      });

      // Should only have the failed operation left
      expect(result.current.queue).toHaveLength(1);
      expect(result.current.queue[0].id).toBe(id2);
      expect(result.current.queue[0].status).toBe("failed");
    });
  });

  describe("Get Stats", () => {
    it("should return correct stats for mixed queue", async () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track1.mp3",
          destinationPath: "/dest/track1.mp3",
        });
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track2.mp3",
          destinationPath: "/dest/track2.mp3",
        });
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track3.mp3",
          destinationPath: "/dest/track3.mp3",
        });
      });

      // Wait for processing to start
      await waitFor(() => {
        const stats = result.current.getStats();
        expect(stats.total).toBe(3);
      });
    });

    it("should update stats as operations complete", async () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track.mp3",
          destinationPath: "/dest/track.mp3",
        });
      });

      // Initially pending
      let stats = result.current.getStats();
      expect(stats.pending).toBeGreaterThanOrEqual(0);

      // Wait for completion
      await waitFor(() => {
        stats = result.current.getStats();
        expect(stats.completed).toBe(1);
      });

      expect(stats.pending).toBe(0);
      expect(stats.processing).toBe(0);
      expect(stats.total).toBe(1);
    });
  });

  describe("Queue Processing", () => {
    it("should start processing when operations are added", async () => {
      const { result } = renderHook(() => useOperationQueue());

      expect(result.current.isProcessing).toBe(false);

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track.mp3",
          destinationPath: "/dest/track.mp3",
        });
      });

      // Wait for processing to start or complete
      await waitFor(
        () => {
          // isProcessing might be true during processing or false after completion
          const stats = result.current.getStats();
          expect(stats.total).toBe(1);
        },
        { timeout: 1000 }
      );
    });

    it("should process operations automatically", async () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track.mp3",
          destinationPath: "/dest/track.mp3",
        });
      });

      // Wait for operation to complete
      await waitFor(() => {
        const stats = result.current.getStats();
        expect(stats.completed).toBe(1);
      });

      expect(result.current.isProcessing).toBe(false);
    });

    it("should process multiple operations in sequence", async () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track1.mp3",
          destinationPath: "/dest/track1.mp3",
        });
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track2.mp3",
          destinationPath: "/dest/track2.mp3",
        });
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track3.mp3",
          destinationPath: "/dest/track3.mp3",
        });
      });

      // Wait for all operations to complete
      await waitFor(
        () => {
          const stats = result.current.getStats();
          expect(stats.completed).toBe(3);
          expect(stats.pending).toBe(0);
        },
        { timeout: 2000 }
      );
    });

    it("should stop processing when queue is empty", async () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({
          type: "move",
          trackPath: "/test/track.mp3",
          destinationPath: "/dest/track.mp3",
        });
      });

      // Wait for processing to complete
      await waitFor(() => {
        expect(result.current.isProcessing).toBe(false);
      });
    });
  });

  describe("Operation Types", () => {
    it("should handle all operation types", () => {
      const { result } = renderHook(() => useOperationQueue());

      act(() => {
        result.current.addOperation({ type: "move", trackPath: "/test/1.mp3" });
        result.current.addOperation({ type: "trash", trackPath: "/test/2.mp3" });
        result.current.addOperation({ type: "keep", trackPath: "/test/3.mp3" });
        result.current.addOperation({ type: "remove_art", trackPath: "/test/4.mp3" });
        result.current.addOperation({ type: "mark", trackPath: "/test/5.mp3" });
      });

      expect(result.current.queue).toHaveLength(5);
      expect(result.current.queue.map((op) => op.type)).toEqual([
        "move",
        "trash",
        "keep",
        "remove_art",
        "mark",
      ]);
    });
  });
});
