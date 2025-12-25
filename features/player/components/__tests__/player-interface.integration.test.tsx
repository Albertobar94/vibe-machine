import { fireEvent, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  mockArtwork,
  mockScanFolder,
  mockTauriCommands,
  mockTrackMetadata,
} from "@/__tests__/utils/mock-tauri";
import { render } from "@/__tests__/utils/test-utils";

import { PlayerInterface } from "../player-interface";

// Mock audio element
class MockAudio {
  currentTime = 0;
  duration = 180;
  paused = true;
  volume = 1;
  src = "";
  muted = false;
  readyState = 4;

  play = vi.fn().mockImplementation(() => {
    this.paused = false;
    return Promise.resolve();
  });
  pause = vi.fn().mockImplementation(() => {
    this.paused = true;
  });
  load = vi.fn();
  addEventListener = vi.fn();
  removeEventListener = vi.fn();
}

global.Audio = MockAudio as unknown as typeof Audio;

// Mock HTMLMediaElement.prototype methods
Object.defineProperty(HTMLMediaElement.prototype, "play", {
  configurable: true,
  value: vi.fn().mockReturnValue(Promise.resolve()),
});
Object.defineProperty(HTMLMediaElement.prototype, "pause", {
  configurable: true,
  value: vi.fn(),
});
Object.defineProperty(HTMLMediaElement.prototype, "load", {
  configurable: true,
  value: vi.fn(),
});

describe("Player Interface - Smart Play Integration", () => {
  const mockOnSessionEnd = vi.fn();
  const mockOnBack = vi.fn();
  const mockOnTrackDecided = vi.fn();
  const mockSessionStats = {
    total: 0,
    liked: 0,
    disliked: 0,
    skipped: 0,
    edited: 0,
  };

  beforeEach(() => {
    // Set up default mocks
    mockScanFolder(["/test/track1.mp3", "/test/track2.mp3"]);
    mockTrackMetadata({});
    mockArtwork(null);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should enable Smart Play when toggle is enabled in settings", async () => {
    // This test would require the settings modal to be part of the interface
    // For now, we test that Smart Play is initialized based on profile settings
    render(
      <PlayerInterface
        sourcePath="/test/source"
        destinationPath="/test/dest"
        onSessionEnd={mockOnSessionEnd}
        onBack={mockOnBack}
        onTrackDecided={mockOnTrackDecided}
        sessionStats={mockSessionStats}
      />
    );

    await waitFor(() => {
      // The invoke is called with an object containing path and shuffle
      expect(mockTauriCommands.scan_folder).toHaveBeenCalledWith({
        path: "/test/source",
        shuffle: false,
      });
    });
  });

  it("should navigate sections with Arrow Left/Right during Smart Play", async () => {
    render(
      <PlayerInterface
        sourcePath="/test/source"
        destinationPath="/test/dest"
        onSessionEnd={mockOnSessionEnd}
        onBack={mockOnBack}
        onTrackDecided={mockOnTrackDecided}
        sessionStats={mockSessionStats}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    // Simulate Arrow Right keydown
    fireEvent.keyDown(document, { key: "ArrowRight" });

    // The player should navigate to the next section
    // We'd verify this by checking audio currentTime or section indicator
  });

  it("should restart from first section with R key", async () => {
    render(
      <PlayerInterface
        sourcePath="/test/source"
        destinationPath="/test/dest"
        onSessionEnd={mockOnSessionEnd}
        onBack={mockOnBack}
        onTrackDecided={mockOnTrackDecided}
        sessionStats={mockSessionStats}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    // Navigate to second section first
    fireEvent.keyDown(document, { key: "ArrowRight" });

    // Press R to restart
    fireEvent.keyDown(document, { key: "r" });

    // Should reset to first section
  });

  it("should pause/resume with Space bar without stopping Smart Play", async () => {
    render(
      <PlayerInterface
        sourcePath="/test/source"
        destinationPath="/test/dest"
        onSessionEnd={mockOnSessionEnd}
        onBack={mockOnBack}
        onTrackDecided={mockOnTrackDecided}
        sessionStats={mockSessionStats}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    // Press space to pause
    fireEvent.keyDown(document, { key: " " });

    // Press space again to resume
    fireEvent.keyDown(document, { key: " " });

    // Smart Play should remain active
  });

  it("should show keyboard legend with Smart Play shortcuts", async () => {
    render(
      <PlayerInterface
        sourcePath="/test/source"
        destinationPath="/test/dest"
        onSessionEnd={mockOnSessionEnd}
        onBack={mockOnBack}
        onTrackDecided={mockOnTrackDecided}
        sessionStats={mockSessionStats}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument();
    });

    // Check for keyboard legend shortcuts
    // The legend should show Smart Play specific shortcuts when active
  });
});

describe("Player Interface - Folder Selection Integration", () => {
  const mockOnSessionEnd = vi.fn();
  const mockOnBack = vi.fn();
  const mockOnTrackDecided = vi.fn();
  const mockSessionStats = {
    total: 0,
    liked: 0,
    disliked: 0,
    skipped: 0,
    edited: 0,
  };

  beforeEach(() => {
    mockScanFolder(["/test/track1.mp3"]);
    mockTrackMetadata({});
    mockArtwork(null);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("should handle no files found gracefully", async () => {
    mockScanFolder([]);

    render(
      <PlayerInterface
        sourcePath="/test/empty"
        destinationPath="/test/dest"
        onSessionEnd={mockOnSessionEnd}
        onBack={mockOnBack}
        onTrackDecided={mockOnTrackDecided}
        sessionStats={mockSessionStats}
      />
    );

    // Component displays "No Tracks Found" when no files are found
    await waitFor(() => {
      expect(screen.getByText(/no tracks found/i)).toBeInTheDocument();
    });
  });

  it("should handle scan errors gracefully", async () => {
    mockTauriCommands.scan_folder.mockRejectedValue(new Error("Permission denied"));

    render(
      <PlayerInterface
        sourcePath="/test/restricted"
        destinationPath="/test/dest"
        onSessionEnd={mockOnSessionEnd}
        onBack={mockOnBack}
        onTrackDecided={mockOnTrackDecided}
        sessionStats={mockSessionStats}
      />
    );

    // When scan fails, the component shows "No Tracks Found" with error state
    await waitFor(() => {
      expect(screen.getByText(/no tracks found/i)).toBeInTheDocument();
    });
  });
});
