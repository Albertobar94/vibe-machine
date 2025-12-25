/**
 * File Operations API Tests
 *
 * Tests that verify correct parameter mapping between TypeScript and Rust backend
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import { moveFile, moveToTrash } from "@/lib/tauri";

// Mock Tauri invoke
const mockInvoke = vi.fn();
vi.mock("@tauri-apps/api/tauri", () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
}));

describe("File Operations API - Parameter Mapping", () => {
  beforeEach(() => {
    mockInvoke.mockClear();
  });

  describe("moveFile", () => {
    it("should map parameters correctly using camelCase (Tauri auto-converts to snake_case)", async () => {
      mockInvoke.mockResolvedValue(true);

      await moveFile("/test/source.mp3", "/test/dest", true);

      expect(mockInvoke).toHaveBeenCalledWith("move_file", {
        sourcePath: "/test/source.mp3",
        destinationPath: "/test/dest",
        removeArtwork: true,
      });
    });

    it("should use camelCase for all parameters (Tauri converts to snake_case)", async () => {
      mockInvoke.mockResolvedValue(true);

      await moveFile("/source.mp3", "/dest", false);

      const callArgs = mockInvoke.mock.calls[0][1];
      expect(callArgs).toHaveProperty("sourcePath");
      expect(callArgs).toHaveProperty("destinationPath");
      expect(callArgs).toHaveProperty("removeArtwork");
      // Verify camelCase keys (Tauri handles conversion)
      expect(callArgs).not.toHaveProperty("source_path");
      expect(callArgs).not.toHaveProperty("destination_path");
      expect(callArgs).not.toHaveProperty("remove_artwork");
    });
  });

  describe("moveToTrash", () => {
    it("should map parameters correctly using camelCase (Tauri auto-converts to snake_case)", async () => {
      mockInvoke.mockResolvedValue(true);

      await moveToTrash("/test/file.mp3", "/test/.trash");

      expect(mockInvoke).toHaveBeenCalledWith("move_to_trash", {
        sourcePath: "/test/file.mp3",
        trashPath: "/test/.trash",
      });
    });

    it("should work with custom trash path", async () => {
      mockInvoke.mockResolvedValue(true);

      await moveToTrash("/test/music/file.mp3", "/test/music/.vibe_machine_trash");

      expect(mockInvoke).toHaveBeenCalledWith("move_to_trash", {
        sourcePath: "/test/music/file.mp3",
        trashPath: "/test/music/.vibe_machine_trash",
      });
    });

    it("should use camelCase for parameters (Tauri converts to snake_case)", async () => {
      mockInvoke.mockResolvedValue(true);

      await moveToTrash("/file.mp3", "/.vibe_machine_trash");

      const callArgs = mockInvoke.mock.calls[0][1];
      expect(callArgs).toHaveProperty("sourcePath");
      expect(callArgs).toHaveProperty("trashPath");
      // Verify camelCase keys (Tauri handles conversion)
      expect(callArgs).not.toHaveProperty("source_path");
      expect(callArgs).not.toHaveProperty("trash_path");
    });
  });
});
