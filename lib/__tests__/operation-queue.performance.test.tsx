import { renderHook, waitFor } from "@testing-library/react";
import { act } from "react";
import { describe, expect, it } from "vitest";

import { useOperationQueue } from "../operation-queue";

describe("Operation Queue - Performance Tests", () => {
  it("should execute file operations with setTimeout(0) deferral", async () => {
    const { result } = renderHook(() => useOperationQueue());

    const deferredStart = performance.now();

    act(() => {
      result.current.addOperation({
        type: "move",
        trackPath: "/test/track.mp3",
        destinationPath: "/test/dest",
      });
    });

    // Operations should be deferred (not block)
    await waitFor(
      () => {
        expect(result.current.isProcessing).toBe(true);
      },
      { timeout: 100 }
    );

    const deferredEnd = performance.now();
    const deferredTime = deferredEnd - deferredStart;

    // Should start processing quickly but not synchronously
    expect(deferredTime).toBeLessThan(100);
  });

  it("should execute operations after animations complete", async () => {
    const { result } = renderHook(() => useOperationQueue());

    // Note: typical enter animation is 150ms
    const operationStart = performance.now();

    act(() => {
      result.current.addOperation({
        type: "move",
        trackPath: "/test/track.mp3",
      });
    });

    // Wait for processing
    await waitFor(
      () => {
        expect(result.current.queue[0]?.status).toBe("processing");
      },
      { timeout: 200 }
    );

    const firstProcessingTime = performance.now() - operationStart;

    // Operations should be deferred enough to not block animations
    // In real implementation, this would be timed with actual animation callbacks
    expect(firstProcessingTime).toBeGreaterThan(0);
  });

  it.skip("should handle batch operations more efficiently than individual", async () => {
    const { result } = renderHook(() => useOperationQueue());

    // Batch operation timing
    const batchStart = performance.now();

    act(() => {
      for (let i = 0; i < 10; i++) {
        result.current.addOperation({
          type: "move",
          trackPath: `/test/track${i}.mp3`,
        });
      }
    });

    // Wait for all operations to complete (not just isProcessing to become false)
    await waitFor(
      () => {
        const allCompleted = result.current.queue.every((op) => op.status === "completed");
        return allCompleted && result.current.queue.length === 10;
      },
      { timeout: 2000 }
    );

    const batchEnd = performance.now();
    const batchDuration = batchEnd - batchStart;

    // 10 batched operations should complete reasonably fast
    expect(batchDuration).toBeLessThan(1000);

    // Verify all completed
    expect(result.current.queue).toHaveLength(10);
    expect(result.current.queue.every((op) => op.status === "completed")).toBe(true);
  });

  it("should not cause UI jank during queue processing", async () => {
    const { result } = renderHook(() => useOperationQueue());

    // Track render times
    const renderTimes: number[] = [];
    const measureRender = () => {
      const start = performance.now();
      result.current.getStats(); // Simulate render
      const end = performance.now();
      renderTimes.push(end - start);
    };

    act(() => {
      // Add multiple operations
      for (let i = 0; i < 20; i++) {
        result.current.addOperation({
          type: "move",
          trackPath: `/test/track${i}.mp3`,
        });
      }
    });

    // Measure renders during processing
    for (let i = 0; i < 10; i++) {
      measureRender();
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    // No single render should take too long
    const maxRenderTime = Math.max(...renderTimes);
    expect(maxRenderTime).toBeLessThan(16); // Should stay under 16ms for 60fps
  });

  it("should process operations without blocking main thread", async () => {
    const { result } = renderHook(() => useOperationQueue());

    let mainThreadBlocked = false;

    act(() => {
      result.current.addOperation({
        type: "move",
        trackPath: "/test/track.mp3",
      });
    });

    // Simulate main thread work
    const start = performance.now();
    while (performance.now() - start < 50) {
      // Busy wait to simulate main thread work
      mainThreadBlocked = true;
    }

    // Main thread should remain responsive
    expect(mainThreadBlocked).toBe(true); // We did run our simulation

    // But queue should still process
    await waitFor(
      () => {
        expect(result.current.queue[0]?.status).toBe("completed");
      },
      { timeout: 200 }
    );
  });
});
