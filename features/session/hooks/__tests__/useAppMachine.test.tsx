import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useAppMachine } from "../useAppMachine";

// Mock the scanFolder API
vi.mock("../../api/tauri", () => ({
  scanFolder: vi.fn(),
}));

import { scanFolder } from "../../api/tauri";

const mockScanFolder = vi.mocked(scanFolder);

describe("useAppMachine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Initial State", () => {
    it("should start in setup state", () => {
      const { result } = renderHook(() => useAppMachine());

      expect(result.current.isSetup).toBe(true);
      expect(result.current.isPlaying).toBe(false);
      expect(result.current.isSummary).toBe(false);
    });

    it("should have null folders initially", () => {
      const { result } = renderHook(() => useAppMachine());

      expect(result.current.sourceFolder).toBeNull();
      expect(result.current.destFolder).toBeNull();
      expect(result.current.editFolder).toBeNull();
    });

    it("should have empty tracks initially", () => {
      const { result } = renderHook(() => useAppMachine());

      expect(result.current.tracks).toEqual([]);
      expect(result.current.currentTrack).toBeNull();
    });

    it("should have zero session stats initially", () => {
      const { result } = renderHook(() => useAppMachine());

      expect(result.current.sessionStats.total).toBe(0);
      expect(result.current.sessionStats.liked).toBe(0);
      expect(result.current.sessionStats.disliked).toBe(0);
      expect(result.current.sessionStats.skipped).toBe(0);
    });
  });

  describe("Folder Selection", () => {
    it("should update source folder when selectSource is called", async () => {
      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path/to/music");
      });

      await waitFor(() => {
        expect(result.current.sourceFolder).toBe("/path/to/music");
      });
    });

    it("should update destination folder when selectDest is called", async () => {
      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectDest("/path/to/liked");
      });

      await waitFor(() => {
        expect(result.current.destFolder).toBe("/path/to/liked");
      });
    });

    it("should clear destination folder when clearDest is called", async () => {
      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectDest("/path/to/liked");
      });

      await waitFor(() => {
        expect(result.current.destFolder).toBe("/path/to/liked");
      });

      act(() => {
        result.current.clearDest();
      });

      await waitFor(() => {
        expect(result.current.destFolder).toBeNull();
      });
    });

    it("should update edit folder when selectEdit is called", async () => {
      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectEdit("/path/to/edit");
      });

      await waitFor(() => {
        expect(result.current.editFolder).toBe("/path/to/edit");
      });
    });

    it("should clear edit folder when clearEdit is called", async () => {
      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectEdit("/path/to/edit");
      });

      await waitFor(() => {
        expect(result.current.editFolder).toBe("/path/to/edit");
      });

      act(() => {
        result.current.clearEdit();
      });

      await waitFor(() => {
        expect(result.current.editFolder).toBeNull();
      });
    });
  });

  describe("Session Start", () => {
    it("should transition to scanning state when startSession is called", async () => {
      mockScanFolder.mockImplementation(
        () => new Promise(() => {}) // Never resolves, to keep scanning state
      );

      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path/to/music");
      });

      await waitFor(() => {
        expect(result.current.sourceFolder).toBe("/path/to/music");
      });

      // Don't await - we want to check scanning state
      act(() => {
        result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isScanning).toBe(true);
      });
    });

    it("should transition to playing state on successful scan", async () => {
      mockScanFolder.mockResolvedValue({
        tracks: ["/track1.mp3", "/track2.mp3"],
        ignored: 0,
        alreadyLiked: 0,
      });

      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path/to/music");
      });

      await waitFor(() => {
        expect(result.current.sourceFolder).toBe("/path/to/music");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isPlaying).toBe(true);
      });

      expect(result.current.tracks).toHaveLength(2);
      expect(result.current.sessionStats.total).toBe(2);
    });

    it("should show error state on scan failure", async () => {
      mockScanFolder.mockRejectedValue(new Error("Folder not found"));

      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/invalid/path");
      });

      await waitFor(() => {
        expect(result.current.sourceFolder).toBe("/invalid/path");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      expect(result.current.error).toBe("Folder not found");
    });

    it("should show noTracks state when scan returns empty", async () => {
      mockScanFolder.mockResolvedValue({
        tracks: [],
        ignored: 0,
        alreadyLiked: 10,
      });

      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path/to/music");
      });

      await waitFor(() => {
        expect(result.current.sourceFolder).toBe("/path/to/music");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isNoTracks).toBe(true);
      });
    });

    it("should allow retry after error", async () => {
      mockScanFolder
        .mockRejectedValueOnce(new Error("Network error"))
        .mockResolvedValueOnce({
          tracks: ["/track1.mp3"],
          ignored: 0,
          alreadyLiked: 0,
        });

      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path/to/music");
      });

      await waitFor(() => {
        expect(result.current.sourceFolder).toBe("/path/to/music");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isError).toBe(true);
      });

      act(() => {
        result.current.retryScan();
      });

      await waitFor(() => {
        expect(result.current.isScanning).toBe(true);
      });
    });
  });

  describe("Track Decisions", () => {
    beforeEach(async () => {
      mockScanFolder.mockResolvedValue({
        tracks: ["/track1.mp3", "/track2.mp3", "/track3.mp3"],
        ignored: 0,
        alreadyLiked: 0,
      });
    });

    it("should update stats on like decision", async () => {
      // Reset and set mock explicitly in this test
      mockScanFolder.mockReset();
      mockScanFolder.mockResolvedValue({
        tracks: ["/track1.mp3", "/track2.mp3", "/track3.mp3"],
        ignored: 0,
        alreadyLiked: 0,
      });

      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isPlaying).toBe(true);
        expect(result.current.tracks.length).toBe(3);
      });

      act(() => {
        result.current.trackDecided("like");
      });

      await waitFor(() => {
        expect(result.current.sessionStats.liked).toBe(1);
        expect(result.current.currentTrackIndex).toBe(1);
      });
    });

    it("should update stats on dislike decision", async () => {
      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isPlaying).toBe(true);
      });

      act(() => {
        result.current.trackDecided("dislike");
      });

      await waitFor(() => {
        expect(result.current.sessionStats.disliked).toBe(1);
      });
    });

    it("should update stats on skip decision", async () => {
      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isPlaying).toBe(true);
      });

      act(() => {
        result.current.trackDecided("skip");
      });

      await waitFor(() => {
        expect(result.current.sessionStats.skipped).toBe(1);
      });
    });

    it("should track currentTrack correctly", async () => {
      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isPlaying).toBe(true);
      });

      expect(result.current.currentTrack).toBe("/track1.mp3");

      act(() => {
        result.current.trackDecided("like");
      });

      await waitFor(() => {
        expect(result.current.currentTrack).toBe("/track2.mp3");
      });
    });

    it("should transition to summary after all tracks", async () => {
      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isPlaying).toBe(true);
      });

      act(() => {
        result.current.trackDecided("like");
      });

      await waitFor(() => {
        expect(result.current.currentTrackIndex).toBe(1);
      });

      act(() => {
        result.current.trackDecided("dislike");
      });

      await waitFor(() => {
        expect(result.current.currentTrackIndex).toBe(2);
      });

      act(() => {
        result.current.trackDecided("skip");
      });

      await waitFor(() => {
        expect(result.current.isSummary).toBe(true);
      });
    });
  });

  describe("Session End", () => {
    it("should transition to summary on quitSession", async () => {
      mockScanFolder.mockResolvedValue({
        tracks: ["/track1.mp3", "/track2.mp3"],
        ignored: 0,
        alreadyLiked: 0,
      });

      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isPlaying).toBe(true);
      });

      act(() => {
        result.current.quitSession();
      });

      await waitFor(() => {
        expect(result.current.isSummary).toBe(true);
      });
    });

    it("should reset to setup on restart", async () => {
      mockScanFolder.mockResolvedValue({
        tracks: ["/track1.mp3"],
        ignored: 0,
        alreadyLiked: 0,
      });

      const { result } = renderHook(() => useAppMachine());

      act(() => {
        result.current.selectSource("/path");
      });

      await act(async () => {
        await result.current.startSession();
      });

      await waitFor(() => {
        expect(result.current.isPlaying).toBe(true);
      });

      act(() => {
        result.current.trackDecided("like");
      });

      await waitFor(() => {
        expect(result.current.isSummary).toBe(true);
      });

      act(() => {
        result.current.restart();
      });

      await waitFor(() => {
        expect(result.current.isSetup).toBe(true);
      });

      expect(result.current.tracks).toEqual([]);
      expect(result.current.sessionStats.total).toBe(0);
    });
  });
});
