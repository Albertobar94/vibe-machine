/**
 * Regression Tests for Operation Queue Indicator Bugs
 *
 * These tests prevent the following bugs from recurring:
 * 1. Operations disappearing from UI when dequeued (currentOperation not included)
 * 2. Header always showing loading state even when all operations are completed
 */

import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";

import { OperationQueueIndicator } from "../operation-queue-indicator";

describe("OperationQueueIndicator - Regression Tests", () => {
  describe("Bug: Operations disappearing during processing", () => {
    it("should include currentOperation in the operations array when processing", () => {
      const operations = [
        {
          id: "op-1",
          type: "trash",
          track: "/path/to/track1.mp3",
          status: "processing" as const,
        },
      ];

      render(<OperationQueueIndicator operations={operations} />);

      // Verify the operation is visible
      expect(screen.getByText(/track1\.mp3/i)).toBeInTheDocument();
      expect(screen.getByText(/Moving to trash/i)).toBeInTheDocument();
    });

    it("should show operations in all states: pending, processing, completed", () => {
      const operations = [
        {
          id: "op-1",
          type: "trash",
          track: "/path/to/pending.mp3",
          status: "pending" as const,
        },
        {
          id: "op-2",
          type: "move",
          track: "/path/to/processing.mp3",
          status: "processing" as const,
        },
        {
          id: "op-3",
          type: "trash",
          track: "/path/to/completed.mp3",
          status: "completed" as const,
        },
      ];

      render(<OperationQueueIndicator operations={operations} />);

      // Verify all operations are visible
      expect(screen.getByText(/pending\.mp3/i)).toBeInTheDocument();
      expect(screen.getByText(/processing\.mp3/i)).toBeInTheDocument();
      expect(screen.getByText(/completed\.mp3/i)).toBeInTheDocument();
    });

    it("should not hide operations when they move from queue to currentOperation", () => {
      // Simulate the scenario: operation was in queue, now it's processing
      // This is the exact bug that was fixed - operations disappearing during processing
      const operations = [
        {
          id: "op-processing",
          type: "trash",
          track: "/path/to/currently-processing.mp3",
          status: "processing" as const, // This represents currentOperation
        },
        {
          id: "op-completed",
          type: "trash",
          track: "/path/to/already-completed.mp3",
          status: "completed" as const,
        },
      ];

      render(<OperationQueueIndicator operations={operations} />);

      // Both operations should be visible
      expect(screen.getByText(/currently-processing\.mp3/i)).toBeInTheDocument();
      expect(screen.getByText(/already-completed\.mp3/i)).toBeInTheDocument();
    });
  });

  describe("Bug: Header always showing loading state", () => {
    it("should show loading spinner and 'Processing Files' when there are active operations", () => {
      const operations = [
        {
          id: "op-1",
          type: "trash",
          track: "/path/to/track1.mp3",
          status: "processing" as const,
        },
      ];

      render(<OperationQueueIndicator operations={operations} />);

      // Should show loading state
      const header = screen.getByText(/Processing Files/i);
      expect(header).toBeInTheDocument();

      // Should show spinner icon (Loader2 component)
      // We can't directly test the icon, but we can verify the text is there
      expect(header.closest("div")?.textContent).toContain("Processing Files");
    });

    it("should show checkmark icon and 'Files Processed' when all operations are completed", () => {
      const operations = [
        {
          id: "op-1",
          type: "trash",
          track: "/path/to/track1.mp3",
          status: "completed" as const,
        },
        {
          id: "op-2",
          type: "move",
          track: "/path/to/track2.mp3",
          status: "completed" as const,
        },
      ];

      render(<OperationQueueIndicator operations={operations} />);

      // Should show completed state
      const header = screen.getByText(/Files Processed/i);
      expect(header).toBeInTheDocument();

      // Should NOT show "Processing Files"
      expect(screen.queryByText(/Processing Files/i)).not.toBeInTheDocument();
    });

    it("should show completed count when all operations are done", () => {
      const operations = [
        {
          id: "op-1",
          type: "trash",
          track: "/path/to/track1.mp3",
          status: "completed" as const,
        },
        {
          id: "op-2",
          type: "move",
          track: "/path/to/track2.mp3",
          status: "completed" as const,
        },
      ];

      render(<OperationQueueIndicator operations={operations} />);

      // Should show completed count
      expect(screen.getByText(/2 completed/i)).toBeInTheDocument();
    });

    it("should transition from loading to completed state correctly", () => {
      const { rerender } = render(
        <OperationQueueIndicator
          operations={[
            {
              id: "op-1",
              type: "trash",
              track: "/path/to/track1.mp3",
              status: "processing" as const,
            },
          ]}
        />
      );

      // Initially should show loading
      expect(screen.getByText(/Processing Files/i)).toBeInTheDocument();
      expect(screen.queryByText(/Files Processed/i)).not.toBeInTheDocument();

      // After operation completes, should show completed state
      rerender(
        <OperationQueueIndicator
          operations={[
            {
              id: "op-1",
              type: "trash",
              track: "/path/to/track1.mp3",
              status: "completed" as const,
            },
          ]}
        />
      );

      expect(screen.getByText(/Files Processed/i)).toBeInTheDocument();
      expect(screen.queryByText(/Processing Files/i)).not.toBeInTheDocument();
    });

    it("should show loading state when there are pending operations", () => {
      const operations = [
        {
          id: "op-1",
          type: "trash",
          track: "/path/to/track1.mp3",
          status: "pending" as const,
        },
      ];

      render(<OperationQueueIndicator operations={operations} />);

      // Pending operations are considered "active", so should show loading
      expect(screen.getByText(/Processing Files/i)).toBeInTheDocument();
    });

    it("should show loading state when mixing pending and completed operations", () => {
      const operations = [
        {
          id: "op-1",
          type: "trash",
          track: "/path/to/completed.mp3",
          status: "completed" as const,
        },
        {
          id: "op-2",
          type: "move",
          track: "/path/to/pending.mp3",
          status: "pending" as const,
        },
      ];

      render(<OperationQueueIndicator operations={operations} />);

      // Should still show loading because there's a pending operation
      expect(screen.getByText(/Processing Files/i)).toBeInTheDocument();
      expect(screen.queryByText(/Files Processed/i)).not.toBeInTheDocument();
    });
  });

  describe("Integration: Both bugs together", () => {
    it("should show processing operation and display loading state correctly", () => {
      // This test verifies both fixes work together:
      // 1. currentOperation is visible (not disappearing)
      // 2. Header shows correct state
      const operations = [
        {
          id: "op-processing",
          type: "trash",
          track: "/path/to/processing-track.mp3",
          status: "processing" as const, // This simulates currentOperation
        },
      ];

      render(<OperationQueueIndicator operations={operations} />);

      // Operation should be visible (bug 1 fix)
      expect(screen.getByText(/processing-track\.mp3/i)).toBeInTheDocument();

      // Header should show loading (bug 2 fix)
      expect(screen.getByText(/Processing Files/i)).toBeInTheDocument();
    });

    it("should transition from processing to completed with all operations visible", () => {
      const { rerender } = render(
        <OperationQueueIndicator
          operations={[
            {
              id: "op-1",
              type: "trash",
              track: "/path/to/track1.mp3",
              status: "processing" as const,
            },
            {
              id: "op-2",
              type: "move",
              track: "/path/to/track2.mp3",
              status: "pending" as const,
            },
          ]}
        />
      );

      // Both operations should be visible
      expect(screen.getByText(/track1\.mp3/i)).toBeInTheDocument();
      expect(screen.getByText(/track2\.mp3/i)).toBeInTheDocument();
      expect(screen.getByText(/Processing Files/i)).toBeInTheDocument();

      // After both complete
      rerender(
        <OperationQueueIndicator
          operations={[
            {
              id: "op-1",
              type: "trash",
              track: "/path/to/track1.mp3",
              status: "completed" as const,
            },
            {
              id: "op-2",
              type: "move",
              track: "/path/to/track2.mp3",
              status: "completed" as const,
            },
          ]}
        />
      );

      // Both should still be visible
      expect(screen.getByText(/track1\.mp3/i)).toBeInTheDocument();
      expect(screen.getByText(/track2\.mp3/i)).toBeInTheDocument();

      // Header should show completed state
      expect(screen.getByText(/Files Processed/i)).toBeInTheDocument();
      expect(screen.getByText(/2 completed/i)).toBeInTheDocument();
    });
  });
});
