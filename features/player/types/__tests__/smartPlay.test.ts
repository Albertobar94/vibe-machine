import { describe, expect, it } from "vitest";

import { BUILT_IN_PRESETS, DEFAULT_SMART_PLAY_SETTINGS } from "../index";

describe("Smart Play Presets & Types", () => {
  describe("Built-in Presets", () => {
    it("should have 6 built-in presets", () => {
      expect(BUILT_IN_PRESETS).toHaveLength(6);
    });

    it("should have correct preset structure", () => {
      BUILT_IN_PRESETS.forEach((preset) => {
        expect(preset).toHaveProperty("id");
        expect(preset).toHaveProperty("name");
        expect(preset).toHaveProperty("duration");
        expect(preset).toHaveProperty("timestamps");
        expect(preset).toHaveProperty("isBuiltIn");
        expect(preset.isBuiltIn).toBe(true);
      });
    });

    it("should have unique preset IDs", () => {
      const ids = BUILT_IN_PRESETS.map((p) => p.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(ids.length);
    });

    it("should have valid timestamps (sorted ascending)", () => {
      BUILT_IN_PRESETS.forEach((preset) => {
        const sorted = [...preset.timestamps].sort((a, b) => a - b);
        expect(preset.timestamps).toEqual(sorted);
        preset.timestamps.forEach((ts) => {
          expect(ts).toBeGreaterThanOrEqual(0);
        });
      });
    });
  });

  describe("Default Smart Play Settings", () => {
    it("should have enabled set to true by default", () => {
      expect(DEFAULT_SMART_PLAY_SETTINGS.enabled).toBe(true);
    });

    it("should have standard preset as default", () => {
      expect(DEFAULT_SMART_PLAY_SETTINGS.activePresetId).toBe("standard");
    });

    it("should include all built-in presets", () => {
      expect(DEFAULT_SMART_PLAY_SETTINGS.presets).toEqual(BUILT_IN_PRESETS);
    });
  });
});
