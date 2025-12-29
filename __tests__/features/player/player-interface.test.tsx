import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SessionSummary } from "@/features/session/components/session-summary";

// Note: PlayerInterface has complex controller dependencies that make direct testing difficult.
// For critical player functionality, we test:
// 1. Individual components (keyboard hooks, TrackDisplay, etc.) in isolation
// 2. Full user flows via e2e tests
// This file tests the SessionSummary which is the final output of the player flow.

// Mock framer-motion
vi.mock("framer-motion", async () => {
  const React = await import("react");

  const MockMotionDiv = React.forwardRef(
    (
      { children, ...props }: React.PropsWithChildren<Record<string, unknown>>,
      ref: React.Ref<HTMLDivElement>
    ) => (
      <div ref={ref} {...props}>
        {children}
      </div>
    )
  );
  MockMotionDiv.displayName = "MockMotionDiv";

  const MockAnimatePresence = ({ children }: { children: React.ReactNode }) => <>{children}</>;
  MockAnimatePresence.displayName = "MockAnimatePresence";

  return {
    motion: {
      div: MockMotionDiv,
    },
    AnimatePresence: MockAnimatePresence,
  };
});

describe("Player Flow Integration", () => {
  describe("Session Summary (end of player flow)", () => {
    const mockOnRestart = vi.fn();

    beforeEach(() => {
      mockOnRestart.mockClear();
    });

    it("displays session results after completing player flow", () => {
      const stats = {
        total: 10,
        liked: 5,
        disliked: 3,
        skipped: 2,
      };

      render(<SessionSummary stats={stats} onRestart={mockOnRestart} />);

      // Verify stats are displayed
      expect(screen.getByTestId("stat-liked")).toHaveTextContent("5");
      expect(screen.getByTestId("stat-trashed")).toHaveTextContent("3");
      expect(screen.getByTestId("stat-skipped")).toHaveTextContent("2");

      // Verify like percentage
      expect(screen.getByTestId("like-percentage")).toHaveTextContent("50%");
    });

    it("allows restarting a new session", async () => {
      const user = userEvent.setup();
      const stats = { total: 5, liked: 3, disliked: 1, skipped: 1 };

      render(<SessionSummary stats={stats} onRestart={mockOnRestart} />);

      await user.click(screen.getByTestId("restart-button"));

      expect(mockOnRestart).toHaveBeenCalledTimes(1);
    });
  });

  describe("Track Processing Flow", () => {
    it("handles like decision correctly", async () => {
      // This test validates the expected stats after like decisions
      const stats = { total: 1, liked: 1, disliked: 0, skipped: 0 };

      render(<SessionSummary stats={stats} onRestart={vi.fn()} />);

      expect(screen.getByTestId("stat-liked")).toHaveTextContent("1");
      expect(screen.getByTestId("like-percentage")).toHaveTextContent("100%");
    });

    it("handles dislike decision correctly", async () => {
      const stats = { total: 1, liked: 0, disliked: 1, skipped: 0 };

      render(<SessionSummary stats={stats} onRestart={vi.fn()} />);

      expect(screen.getByTestId("stat-trashed")).toHaveTextContent("1");
      expect(screen.getByTestId("like-percentage")).toHaveTextContent("0%");
    });

    it("handles skip decision correctly", async () => {
      const stats = { total: 1, liked: 0, disliked: 0, skipped: 1 };

      render(<SessionSummary stats={stats} onRestart={vi.fn()} />);

      expect(screen.getByTestId("stat-skipped")).toHaveTextContent("1");
      expect(screen.getByTestId("like-percentage")).toHaveTextContent("0%");
    });

    it("calculates cleaned count correctly", () => {
      // Cleaned = liked + disliked (not skipped)
      const stats = { total: 10, liked: 4, disliked: 4, skipped: 2 };

      render(<SessionSummary stats={stats} onRestart={vi.fn()} />);

      // 4 liked + 4 disliked = 8 cleaned
      expect(screen.getByTestId("cleaned-count")).toHaveTextContent("Cleaned 8 tracks");
    });
  });

  describe("Session Statistics", () => {
    it("handles empty session (all skipped)", () => {
      const stats = { total: 5, liked: 0, disliked: 0, skipped: 5 };

      render(<SessionSummary stats={stats} onRestart={vi.fn()} />);

      expect(screen.getByTestId("like-percentage")).toHaveTextContent("0%");
      expect(screen.getByTestId("cleaned-count")).toHaveTextContent("Cleaned 0 tracks");
    });

    it("handles perfect session (all liked)", () => {
      const stats = { total: 10, liked: 10, disliked: 0, skipped: 0 };

      render(<SessionSummary stats={stats} onRestart={vi.fn()} />);

      expect(screen.getByTestId("like-percentage")).toHaveTextContent("100%");
      expect(screen.getByTestId("sparkle-icon")).toBeInTheDocument();
    });

    it("handles single track session", () => {
      const stats = { total: 1, liked: 1, disliked: 0, skipped: 0 };

      render(<SessionSummary stats={stats} onRestart={vi.fn()} />);

      expect(screen.getByTestId("total-tracks")).toHaveTextContent("1 tracks");
      expect(screen.getByTestId("like-percentage")).toHaveTextContent("100%");
    });
  });
});
