/**
 * Tauri History API Tests
 *
 * Tests that verify history functions use JSON file storage (~/.vibe_machine/liked_history.json)
 * CURRENT IMPLEMENTATION: mark_liked, get_history, etc. (JSON-based)
 * FUTURE: db_mark_liked, db_get_history, etc. (SQLite - not yet active)
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearHistory,
  getHistory,
  getHistoryStats,
  isLiked,
  markLiked,
  removeFromHistory,
} from "../tauri";

// Mock Tauri invoke
const mockInvoke = vi.fn();
vi.mock("@tauri-apps/api/tauri", () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
}));

describe("History API - JSON File Storage", () => {
  beforeEach(() => {
    mockInvoke.mockClear();
  });

  describe("markLiked", () => {
    it("should call mark_liked (JSON file)", async () => {
      mockInvoke.mockResolvedValue(undefined);

      await markLiked("/test/track.mp3", "like");

      expect(mockInvoke).toHaveBeenCalledWith("mark_liked", {
        path: "/test/track.mp3",
        action: "like",
      });
      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    it("should work with all action types", async () => {
      mockInvoke.mockResolvedValue(undefined);

      const actions = ["like", "dislike", "skip", "edit"];
      for (const action of actions) {
        await markLiked("/test/track.mp3", action);
      }

      expect(mockInvoke).toHaveBeenCalledTimes(4);
      actions.forEach((action, i) => {
        expect(mockInvoke.mock.calls[i][0]).toBe("mark_liked");
        expect(mockInvoke.mock.calls[i][1]).toEqual({
          path: "/test/track.mp3",
          action,
        });
      });
    });
  });

  describe("isLiked", () => {
    it("should call is_liked (JSON file)", async () => {
      mockInvoke.mockResolvedValue(true);

      await isLiked("/test/track.mp3");

      expect(mockInvoke).toHaveBeenCalledWith("is_liked", {
        path: "/test/track.mp3",
      });
    });
  });

  describe("getHistory", () => {
    it("should call get_history (JSON file)", async () => {
      mockInvoke.mockResolvedValue([]);

      await getHistory("/test/folder");

      expect(mockInvoke).toHaveBeenCalledWith("get_history", {
        folder: "/test/folder",
      });
    });

    it("should pass null for folder when not provided", async () => {
      mockInvoke.mockResolvedValue([]);

      await getHistory();

      expect(mockInvoke).toHaveBeenCalledWith("get_history", {
        folder: null,
      });
    });
  });

  describe("getHistoryStats", () => {
    it("should call get_history_stats (JSON file)", async () => {
      mockInvoke.mockResolvedValue({
        total: 0,
        liked: 0,
        disliked: 0,
        skipped: 0,
        edited: 0,
      });

      await getHistoryStats("/test/folder");

      expect(mockInvoke).toHaveBeenCalledWith("get_history_stats", {
        folder: "/test/folder",
      });
    });
  });

  describe("clearHistory", () => {
    it("should call clear_history (JSON file)", async () => {
      mockInvoke.mockResolvedValue(10);

      await clearHistory("/test/folder");

      expect(mockInvoke).toHaveBeenCalledWith("clear_history", {
        folder: "/test/folder",
      });
    });
  });

  describe("removeFromHistory", () => {
    it("should call remove_from_history (JSON file)", async () => {
      mockInvoke.mockResolvedValue(true);

      await removeFromHistory("/test/track.mp3");

      expect(mockInvoke).toHaveBeenCalledWith("remove_from_history", {
        path: "/test/track.mp3",
      });
    });
  });

  describe("Consistency: All history functions use JSON storage", () => {
    it("should use consistent command names (no db_ prefix)", async () => {
      mockInvoke.mockResolvedValue(undefined);

      // Call all history functions
      await markLiked("/test/track.mp3", "like");
      await isLiked("/test/track.mp3");
      await getHistory("/test/folder");
      await getHistoryStats("/test/folder");
      await clearHistory("/test/folder");
      await removeFromHistory("/test/track.mp3");

      // Get all command names called
      const commandNames = mockInvoke.mock.calls.map((call) => call[0]);

      // Verify correct commands used
      expect(commandNames).toEqual([
        "mark_liked",
        "is_liked",
        "get_history",
        "get_history_stats",
        "clear_history",
        "remove_from_history",
      ]);

      // Verify NONE use db_ prefix (that's the future SQLite implementation)
      expect(commandNames.every((cmd) => !cmd.startsWith("db_"))).toBe(true);
    });
  });
});
