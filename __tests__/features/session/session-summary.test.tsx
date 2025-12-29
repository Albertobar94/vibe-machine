import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SessionSummary } from "@/features/session/components/session-summary";

// Mock framer-motion to avoid animation issues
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

describe("SessionSummary", () => {
  const defaultStats = {
    total: 10,
    liked: 5,
    disliked: 3,
    skipped: 2,
  };

  const mockOnRestart = vi.fn();

  beforeEach(() => {
    mockOnRestart.mockClear();
  });

  describe("Stats Display", () => {
    it("displays the correct total tracks processed", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      expect(screen.getByTestId("total-tracks")).toHaveTextContent("You've processed 10 tracks");
    });

    it("displays the correct liked count", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      const likedStat = screen.getByTestId("stat-liked");
      expect(likedStat).toHaveTextContent("5");
      expect(likedStat).toHaveTextContent("Liked");
    });

    it("displays the correct trashed count", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      const trashedStat = screen.getByTestId("stat-trashed");
      expect(trashedStat).toHaveTextContent("3");
      expect(trashedStat).toHaveTextContent("Trashed");
    });

    it("displays the correct skipped count", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      const skippedStat = screen.getByTestId("stat-skipped");
      expect(skippedStat).toHaveTextContent("2");
      expect(skippedStat).toHaveTextContent("Skipped");
    });

    it("displays the cleaned count (liked + disliked)", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      // Cleaned = liked (5) + disliked (3) = 8
      expect(screen.getByTestId("cleaned-count")).toHaveTextContent("Cleaned 8 tracks");
    });
  });

  describe("Like Percentage Calculation", () => {
    it("calculates like percentage correctly", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      // 5 liked out of 10 total = 50%
      expect(screen.getByTestId("like-percentage")).toHaveTextContent("50%");
    });

    it("shows 0% when no tracks processed", () => {
      const emptyStats = { total: 0, liked: 0, disliked: 0, skipped: 0 };
      render(<SessionSummary stats={emptyStats} onRestart={mockOnRestart} />);

      expect(screen.getByTestId("like-percentage")).toHaveTextContent("0%");
    });

    it("shows 100% when all tracks liked", () => {
      const allLikedStats = { total: 5, liked: 5, disliked: 0, skipped: 0 };
      render(<SessionSummary stats={allLikedStats} onRestart={mockOnRestart} />);

      expect(screen.getByTestId("like-percentage")).toHaveTextContent("100%");
    });

    it("rounds percentage to nearest integer", () => {
      const stats = { total: 3, liked: 1, disliked: 1, skipped: 1 };
      render(<SessionSummary stats={stats} onRestart={mockOnRestart} />);

      // 1/3 = 33.33...% -> rounds to 33%
      expect(screen.getByTestId("like-percentage")).toHaveTextContent("33%");
    });
  });

  describe("Sparkle Icon Visibility", () => {
    it("shows sparkle icon when like rate is >= 50%", () => {
      const highLikeStats = { total: 10, liked: 5, disliked: 3, skipped: 2 };
      render(<SessionSummary stats={highLikeStats} onRestart={mockOnRestart} />);

      expect(screen.getByTestId("sparkle-icon")).toBeInTheDocument();
    });

    it("shows sparkle icon when like rate is 100%", () => {
      const allLikedStats = { total: 5, liked: 5, disliked: 0, skipped: 0 };
      render(<SessionSummary stats={allLikedStats} onRestart={mockOnRestart} />);

      expect(screen.getByTestId("sparkle-icon")).toBeInTheDocument();
    });

    it("hides sparkle icon when like rate is < 50%", () => {
      const lowLikeStats = { total: 10, liked: 4, disliked: 4, skipped: 2 };
      render(<SessionSummary stats={lowLikeStats} onRestart={mockOnRestart} />);

      expect(screen.queryByTestId("sparkle-icon")).not.toBeInTheDocument();
    });

    it("hides sparkle icon when like rate is 0%", () => {
      const noLikesStats = { total: 10, liked: 0, disliked: 5, skipped: 5 };
      render(<SessionSummary stats={noLikesStats} onRestart={mockOnRestart} />);

      expect(screen.queryByTestId("sparkle-icon")).not.toBeInTheDocument();
    });
  });

  describe("Restart Button", () => {
    it("renders the restart button", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      expect(screen.getByTestId("restart-button")).toBeInTheDocument();
      expect(screen.getByTestId("restart-button")).toHaveTextContent("Start New Session");
    });

    it("calls onRestart when restart button is clicked", async () => {
      const user = userEvent.setup();
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      await user.click(screen.getByTestId("restart-button"));

      expect(mockOnRestart).toHaveBeenCalledTimes(1);
    });
  });

  describe("UI Elements", () => {
    it("displays the session complete heading", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      expect(screen.getByTestId("session-complete-heading")).toHaveTextContent("Session Complete!");
    });

    it("displays the trophy icon", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      expect(screen.getByTestId("trophy-icon")).toBeInTheDocument();
    });
  });

  describe("Accessibility", () => {
    it("stat cards have correct aria-labels", () => {
      render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

      expect(screen.getByRole("status", { name: "Liked: 5" })).toBeInTheDocument();
      expect(screen.getByRole("status", { name: "Trashed: 3" })).toBeInTheDocument();
      expect(screen.getByRole("status", { name: "Skipped: 2" })).toBeInTheDocument();
    });
  });
});
