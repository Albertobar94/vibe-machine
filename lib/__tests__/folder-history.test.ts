import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  addDestinationFolder,
  addSourceFolder,
  clearHistory,
  getLastDestination,
  getLastSource,
  getRecentDestinations,
  getRecentSources,
  getRootFolder,
  removeFromDestinations,
  removeFromSources,
  setRootFolder,
} from "../folder-history";

describe("Folder History", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe("Root Folder", () => {
    it("should return undefined when no root folder is set", () => {
      expect(getRootFolder()).toBeUndefined();
    });

    it("should set and retrieve root folder", () => {
      setRootFolder("/music");
      expect(getRootFolder()).toBe("/music");
    });

    it("should update root folder", () => {
      setRootFolder("/music");
      setRootFolder("/audio");
      expect(getRootFolder()).toBe("/audio");
    });

    it("should clear root folder when set to undefined", () => {
      setRootFolder("/music");
      setRootFolder(undefined);
      expect(getRootFolder()).toBeUndefined();
    });
  });

  describe("Recent Sources", () => {
    it("should return empty array when no sources are added", () => {
      expect(getRecentSources()).toEqual([]);
    });

    it("should add source folder to recent list", () => {
      addSourceFolder("/music/source1");
      expect(getRecentSources()).toEqual(["/music/source1"]);
    });

    it("should add multiple sources", () => {
      addSourceFolder("/music/source1");
      addSourceFolder("/music/source2");
      expect(getRecentSources()).toEqual(["/music/source2", "/music/source1"]);
    });

    it("should move existing source to front when added again", () => {
      addSourceFolder("/music/source1");
      addSourceFolder("/music/source2");
      addSourceFolder("/music/source3");
      addSourceFolder("/music/source1"); // Re-add first

      expect(getRecentSources()).toEqual(["/music/source1", "/music/source3", "/music/source2"]);
    });

    it("should limit recent sources to 10 items", () => {
      for (let i = 1; i <= 12; i++) {
        addSourceFolder(`/music/source${i}`);
      }

      const recent = getRecentSources();
      expect(recent).toHaveLength(10);
      expect(recent[0]).toBe("/music/source12");
      expect(recent[9]).toBe("/music/source3");
    });

    it("should set lastSource when adding source", () => {
      addSourceFolder("/music/source1");
      expect(getLastSource()).toBe("/music/source1");

      addSourceFolder("/music/source2");
      expect(getLastSource()).toBe("/music/source2");
    });
  });

  describe("Recent Destinations", () => {
    it("should return empty array when no destinations are added", () => {
      expect(getRecentDestinations()).toEqual([]);
    });

    it("should add destination folder to recent list", () => {
      addDestinationFolder("/music/dest1");
      expect(getRecentDestinations()).toEqual(["/music/dest1"]);
    });

    it("should add multiple destinations", () => {
      addDestinationFolder("/music/dest1");
      addDestinationFolder("/music/dest2");
      expect(getRecentDestinations()).toEqual(["/music/dest2", "/music/dest1"]);
    });

    it("should move existing destination to front when added again", () => {
      addDestinationFolder("/music/dest1");
      addDestinationFolder("/music/dest2");
      addDestinationFolder("/music/dest3");
      addDestinationFolder("/music/dest1"); // Re-add first

      expect(getRecentDestinations()).toEqual(["/music/dest1", "/music/dest3", "/music/dest2"]);
    });

    it("should limit recent destinations to 10 items", () => {
      for (let i = 1; i <= 12; i++) {
        addDestinationFolder(`/music/dest${i}`);
      }

      const recent = getRecentDestinations();
      expect(recent).toHaveLength(10);
      expect(recent[0]).toBe("/music/dest12");
      expect(recent[9]).toBe("/music/dest3");
    });

    it("should set lastDestination when adding destination", () => {
      addDestinationFolder("/music/dest1");
      expect(getLastDestination()).toBe("/music/dest1");

      addDestinationFolder("/music/dest2");
      expect(getLastDestination()).toBe("/music/dest2");
    });
  });

  describe("Remove from Sources", () => {
    it("should remove source from recent list", () => {
      addSourceFolder("/music/source1");
      addSourceFolder("/music/source2");
      addSourceFolder("/music/source3");

      removeFromSources("/music/source2");

      expect(getRecentSources()).toEqual(["/music/source3", "/music/source1"]);
    });

    it("should update lastSource when removed path was last", () => {
      addSourceFolder("/music/source1");
      addSourceFolder("/music/source2");
      addSourceFolder("/music/source3");

      removeFromSources("/music/source3");

      expect(getLastSource()).toBe("/music/source2");
    });

    it("should not affect lastSource when removed path was not last", () => {
      addSourceFolder("/music/source1");
      addSourceFolder("/music/source2");
      addSourceFolder("/music/source3");

      removeFromSources("/music/source1");

      expect(getLastSource()).toBe("/music/source3");
    });

    it("should handle removing non-existent source", () => {
      addSourceFolder("/music/source1");

      removeFromSources("/music/nonexistent");

      expect(getRecentSources()).toEqual(["/music/source1"]);
    });
  });

  describe("Remove from Destinations", () => {
    it("should remove destination from recent list", () => {
      addDestinationFolder("/music/dest1");
      addDestinationFolder("/music/dest2");
      addDestinationFolder("/music/dest3");

      removeFromDestinations("/music/dest2");

      expect(getRecentDestinations()).toEqual(["/music/dest3", "/music/dest1"]);
    });

    it("should update lastDestination when removed path was last", () => {
      addDestinationFolder("/music/dest1");
      addDestinationFolder("/music/dest2");
      addDestinationFolder("/music/dest3");

      removeFromDestinations("/music/dest3");

      expect(getLastDestination()).toBe("/music/dest2");
    });

    it("should not affect lastDestination when removed path was not last", () => {
      addDestinationFolder("/music/dest1");
      addDestinationFolder("/music/dest2");
      addDestinationFolder("/music/dest3");

      removeFromDestinations("/music/dest1");

      expect(getLastDestination()).toBe("/music/dest3");
    });

    it("should handle removing non-existent destination", () => {
      addDestinationFolder("/music/dest1");

      removeFromDestinations("/music/nonexistent");

      expect(getRecentDestinations()).toEqual(["/music/dest1"]);
    });
  });

  describe("Clear History", () => {
    it("should clear all history data", () => {
      setRootFolder("/music");
      addSourceFolder("/music/source1");
      addDestinationFolder("/music/dest1");

      clearHistory();

      expect(getRootFolder()).toBeUndefined();
      expect(getRecentSources()).toEqual([]);
      expect(getRecentDestinations()).toEqual([]);
      expect(getLastSource()).toBeUndefined();
      expect(getLastDestination()).toBeUndefined();
    });
  });

  describe("localStorage Persistence", () => {
    it("should persist history to localStorage", () => {
      addSourceFolder("/music/source1");
      addDestinationFolder("/music/dest1");
      setRootFolder("/music");

      const saved = localStorage.getItem("vibe-machine-folder-history");
      expect(saved).toBeTruthy();

      const parsed = JSON.parse(saved!);
      expect(parsed.recentSources).toEqual(["/music/source1"]);
      expect(parsed.recentDestinations).toEqual(["/music/dest1"]);
      expect(parsed.rootFolder).toBe("/music");
    });

    it("should load history from localStorage", () => {
      const historyData = {
        recentSources: ["/music/source1", "/music/source2"],
        recentDestinations: ["/music/dest1"],
        rootFolder: "/music",
        lastSource: "/music/source2",
        lastDestination: "/music/dest1",
      };

      localStorage.setItem("vibe-machine-folder-history", JSON.stringify(historyData));

      expect(getRecentSources()).toEqual(["/music/source1", "/music/source2"]);
      expect(getRecentDestinations()).toEqual(["/music/dest1"]);
      expect(getRootFolder()).toBe("/music");
      expect(getLastSource()).toBe("/music/source2");
      expect(getLastDestination()).toBe("/music/dest1");
    });

    it("should handle corrupted localStorage data gracefully", () => {
      localStorage.setItem("vibe-machine-folder-history", "invalid json");

      // Should return defaults without throwing
      expect(getRecentSources()).toEqual([]);
      expect(getRecentDestinations()).toEqual([]);
      expect(getRootFolder()).toBeUndefined();
    });
  });

  describe("Error Handling", () => {
    it("should handle localStorage errors when saving", () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      // Mock localStorage to throw
      const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
      setItemSpy.mockImplementation(() => {
        throw new Error("Quota exceeded");
      });

      // Should not throw
      addSourceFolder("/music/source1");

      expect(consoleSpy).toHaveBeenCalledWith("Failed to save folder history:", expect.any(Error));

      setItemSpy.mockRestore();
      consoleSpy.mockRestore();
    });

    it("should handle localStorage errors when loading", () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

      // Mock localStorage to throw
      const getItemSpy = vi.spyOn(Storage.prototype, "getItem");
      getItemSpy.mockImplementation(() => {
        throw new Error("Storage error");
      });

      // Should return defaults without throwing
      expect(getRecentSources()).toEqual([]);

      expect(consoleSpy).toHaveBeenCalledWith("Failed to load folder history:", expect.any(Error));

      getItemSpy.mockRestore();
      consoleSpy.mockRestore();
    });
  });
});
