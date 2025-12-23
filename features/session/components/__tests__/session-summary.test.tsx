import { fireEvent, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

import { render } from "@/__tests__/utils/test-utils";

import { SessionSummary } from "../session-summary";

describe("Session Summary - Unit Tests", () => {
  const mockOnRestart = vi.fn();

  const defaultStats = {
    total: 20,
    liked: 10,
    disliked: 5,
    skipped: 5,
  };

  it("should calculate like percentage correctly", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    // 10 liked out of 20 total = 50%
    const percentage = screen.getByTestId("like-percentage");
    expect(percentage.textContent).toBe("50%");
  });

  it("should calculate cleaned count correctly", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    // Cleaned = liked + disliked = 10 + 5 = 15
    const cleanedCount = screen.getByTestId("cleaned-count");
    expect(cleanedCount.textContent).toContain("15");
  });

  it("should handle zero total tracks", () => {
    const emptyStats = {
      total: 0,
      liked: 0,
      disliked: 0,
      skipped: 0,
    };

    render(<SessionSummary stats={emptyStats} onRestart={mockOnRestart} />);

    // Should show 0% (avoid division by zero)
    const percentage = screen.getByTestId("like-percentage");
    expect(percentage.textContent).toBe("0%");

    const totalTracks = screen.getByTestId("total-tracks");
    expect(totalTracks.textContent).toContain("0 tracks");
  });

  it("should show sparkle animation when like rate >= 50%", () => {
    const highLikeRate = {
      total: 10,
      liked: 7, // 70%
      disliked: 2,
      skipped: 1,
    };

    render(<SessionSummary stats={highLikeRate} onRestart={mockOnRestart} />);

    // Sparkles icon should be present
    const sparkles = screen.getByTestId("sparkle-icon");
    expect(sparkles).toBeInTheDocument();
  });

  it("should not show sparkle animation when like rate < 50%", () => {
    const lowLikeRate = {
      total: 10,
      liked: 3, // 30%
      disliked: 5,
      skipped: 2,
    };

    render(<SessionSummary stats={lowLikeRate} onRestart={mockOnRestart} />);

    // Sparkles should not be present
    const sparkles = screen.queryByTestId("sparkle-icon");
    expect(sparkles).not.toBeInTheDocument();
  });

  it("should display liked count in stat card", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    const likedCard = screen.getByTestId("stat-liked");
    expect(likedCard).toBeInTheDocument();
    expect(likedCard.textContent).toContain("10");
  });

  it("should display trashed count in stat card", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    const trashedCard = screen.getByTestId("stat-trashed");
    expect(trashedCard).toBeInTheDocument();
    expect(trashedCard.textContent).toContain("5");
  });

  it("should display skipped count in stat card", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    const skippedCard = screen.getByTestId("stat-skipped");
    expect(skippedCard).toBeInTheDocument();
    expect(skippedCard.textContent).toContain("5");
  });

  it("should call onRestart when start new session button is clicked", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    const restartButton = screen.getByTestId("restart-button");
    fireEvent.click(restartButton);

    expect(mockOnRestart).toHaveBeenCalledTimes(1);
  });

  it("should handle 100% like rate", () => {
    const perfectStats = {
      total: 10,
      liked: 10,
      disliked: 0,
      skipped: 0,
    };

    render(<SessionSummary stats={perfectStats} onRestart={mockOnRestart} />);

    const percentage = screen.getByTestId("like-percentage");
    expect(percentage.textContent).toBe("100%");

    // Should show sparkles for 100%
    const sparkles = screen.getByTestId("sparkle-icon");
    expect(sparkles).toBeInTheDocument();
  });

  it("should handle all skipped scenario", () => {
    const allSkipped = {
      total: 10,
      liked: 0,
      disliked: 0,
      skipped: 10,
    };

    render(<SessionSummary stats={allSkipped} onRestart={mockOnRestart} />);

    const percentage = screen.getByTestId("like-percentage");
    expect(percentage.textContent).toBe("0%");

    const cleanedCount = screen.getByTestId("cleaned-count");
    expect(cleanedCount.textContent).toContain("0 tracks");
  });

  it("should round like percentage to nearest integer", () => {
    const stats = {
      total: 3,
      liked: 1, // 33.33...%
      disliked: 1,
      skipped: 1,
    };

    render(<SessionSummary stats={stats} onRestart={mockOnRestart} />);

    // Should be rounded (33%)
    const percentage = screen.getByTestId("like-percentage");
    expect(percentage.textContent).toBe("33%");
  });

  it("should display total processed tracks count", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    const totalTracks = screen.getByTestId("total-tracks");
    expect(totalTracks.textContent).toContain("20 tracks");
  });

  it("should show session complete heading", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    const heading = screen.getByTestId("session-complete-heading");
    expect(heading.textContent).toBe("Session Complete!");
  });

  it("should show trophy icon", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    const trophy = screen.getByTestId("trophy-icon");
    expect(trophy).toBeInTheDocument();
  });

  it("should display motivational message", () => {
    render(<SessionSummary stats={defaultStats} onRestart={mockOnRestart} />);

    expect(screen.getByText(/your library is looking cleaner/i)).toBeInTheDocument();
  });

  it("should show exact like rate at 50% boundary", () => {
    const fiftyPercent = {
      total: 10,
      liked: 5, // Exactly 50%
      disliked: 3,
      skipped: 2,
    };

    render(<SessionSummary stats={fiftyPercent} onRestart={mockOnRestart} />);

    const percentage = screen.getByTestId("like-percentage");
    expect(percentage.textContent).toBe("50%");

    // Should show sparkles at exactly 50%
    const sparkles = screen.getByTestId("sparkle-icon");
    expect(sparkles).toBeInTheDocument();
  });
});
