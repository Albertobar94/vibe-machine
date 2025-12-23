import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import { describe, expect, it } from "vitest";

import { useOperationQueue } from "../operation-queue";

describe("useOperationQueue Hook", () => {
  it("should add operation to queue", () => {
    const { result } = renderHook(() => useOperationQueue());

    act(() => {
      result.current.addOperation({
        type: "move",
        trackPath: "/test/track.mp3",
        destinationPath: "/test/dest",
      });
    });

    expect(result.current.queue).toHaveLength(1);
    expect(result.current.queue[0].type).toBe("move");
    // Status will be "pending" initially, but may transition to "processing" due to auto-processing
    expect(["pending", "processing"]).toContain(result.current.queue[0].status);
  });

  it("should generate unique IDs for operations", () => {
    const { result } = renderHook(() => useOperationQueue());

    let id1: string = "";
    let id2: string = "";

    act(() => {
      id1 = result.current.addOperation({
        type: "move",
        trackPath: "/test/track1.mp3",
      });
      id2 = result.current.addOperation({
        type: "trash",
        trackPath: "/test/track2.mp3",
      });
    });

    expect(id1).not.toBe(id2);
    expect(result.current.queue).toHaveLength(2);
  });

  it("should update operation status", async () => {
    const { result } = renderHook(() => useOperationQueue());

    let opId: string;

    act(() => {
      opId = result.current.addOperation({
        type: "move",
        trackPath: "/test/track.mp3",
      });
    });

    act(() => {
      result.current.updateOperationStatus(opId, "processing");
    });

    expect(result.current.queue[0].status).toBe("processing");

    act(() => {
      result.current.updateOperationStatus(opId, "completed");
    });

    expect(result.current.queue[0].status).toBe("completed");
  });

  it("should update operation with error", () => {
    const { result } = renderHook(() => useOperationQueue());

    let opId: string;

    act(() => {
      opId = result.current.addOperation({
        type: "move",
        trackPath: "/test/track.mp3",
      });
    });

    act(() => {
      result.current.updateOperationStatus(opId, "failed", "File not found");
    });

    expect(result.current.queue[0].status).toBe("failed");
    expect(result.current.queue[0].error).toBe("File not found");
  });

  it("should remove operation from queue", () => {
    const { result } = renderHook(() => useOperationQueue());

    let opId: string;

    act(() => {
      opId = result.current.addOperation({
        type: "move",
        trackPath: "/test/track.mp3",
      });
    });

    expect(result.current.queue).toHaveLength(1);

    act(() => {
      result.current.removeOperation(opId);
    });

    expect(result.current.queue).toHaveLength(0);
  });

  it("should clear completed operations", () => {
    const { result } = renderHook(() => useOperationQueue());

    let id1: string;
    let id2: string;
    let id3: string;

    act(() => {
      id1 = result.current.addOperation({ type: "move", trackPath: "/track1.mp3" });
      id2 = result.current.addOperation({ type: "trash", trackPath: "/track2.mp3" });
      id3 = result.current.addOperation({ type: "move", trackPath: "/track3.mp3" });
    });

    act(() => {
      result.current.updateOperationStatus(id1, "completed");
      result.current.updateOperationStatus(id2, "failed");
      result.current.updateOperationStatus(id3, "pending");
    });

    act(() => {
      result.current.clearCompleted();
    });

    // Should only have the failed and pending operations
    expect(result.current.queue).toHaveLength(2);
    expect(result.current.queue.find((op) => op.id === id1)).toBeUndefined();
    expect(result.current.queue.find((op) => op.id === id2)).toBeDefined();
    expect(result.current.queue.find((op) => op.id === id3)).toBeDefined();
  });

  it("should calculate stats correctly", async () => {
    const { result } = renderHook(() => useOperationQueue());

    let id1: string, id2: string, id3: string, id4: string;

    act(() => {
      id1 = result.current.addOperation({ type: "move", trackPath: "/track1.mp3" });
      id2 = result.current.addOperation({ type: "trash", trackPath: "/track2.mp3" });
      id3 = result.current.addOperation({ type: "move", trackPath: "/track3.mp3" });
      id4 = result.current.addOperation({ type: "move", trackPath: "/track4.mp3" });
    });

    // Wait a tick for initial state to settle, then manually set statuses
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
      result.current.updateOperationStatus(id1, "completed");
      result.current.updateOperationStatus(id2, "processing");
      result.current.updateOperationStatus(id3, "failed");
      result.current.updateOperationStatus(id4, "pending");
    });

    const stats = result.current.getStats();

    expect(stats.total).toBe(4);
    expect(stats.pending).toBe(1);
    expect(stats.processing).toBe(1);
    expect(stats.completed).toBe(1);
    expect(stats.failed).toBe(1);
  });

  it("should process queue operations sequentially", async () => {
    const { result } = renderHook(() => useOperationQueue());

    act(() => {
      result.current.addOperation({ type: "move", trackPath: "/track1.mp3" });
      result.current.addOperation({ type: "trash", trackPath: "/track2.mp3" });
    });

    // Processing may start immediately or after a tick
    // Just wait for it to be true at some point
    await waitFor(
      () => {
        expect(result.current.isProcessing).toBe(true);
      },
      { timeout: 100 }
    );

    // Wait for processing to complete
    await waitFor(
      () => {
        expect(result.current.isProcessing).toBe(false);
        expect(result.current.queue.every((op) => op.status === "completed")).toBe(true);
      },
      { timeout: 500 }
    );
  });

  it("should not affect pending/processing operations when clearing completed", () => {
    const { result } = renderHook(() => useOperationQueue());

    let pendingId: string;
    let processingId: string;

    act(() => {
      result.current.addOperation({ type: "move", trackPath: "/completed.mp3" });
      pendingId = result.current.addOperation({ type: "move", trackPath: "/pending.mp3" });
      processingId = result.current.addOperation({ type: "move", trackPath: "/processing.mp3" });
    });

    act(() => {
      result.current.updateOperationStatus(result.current.queue[0].id, "completed");
      result.current.updateOperationStatus(processingId, "processing");
    });

    act(() => {
      result.current.clearCompleted();
    });

    expect(result.current.queue).toHaveLength(2);
    expect(result.current.queue.some((op) => op.id === pendingId)).toBe(true);
    expect(result.current.queue.some((op) => op.id === processingId)).toBe(true);
  });
});
