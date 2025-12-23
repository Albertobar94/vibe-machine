import { renderHook } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { AppProvider, useApp } from "../store";

describe("Store - Profile Management", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe("Initial State", () => {
    it("should initialize with default profile", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result.current.profile.id).toBe("default");
      expect(result.current.profile.name).toBe("Default");
      expect(result.current.profiles).toHaveLength(1);
    });

    it("should initialize with default theme", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result.current.theme).toBeDefined();
      expect(result.current.theme.id).toBeTruthy();
    });

    it("should initialize with default Smart Play settings", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result.current.profile.smartPlay).toEqual({
        enabled: true,
        duration: 8,
        timestamps: [45, 90, 180, 270],
      });
    });

    it("should initialize with default edit folder settings", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result.current.profile.editFolder).toEqual({
        enabled: false,
        folderPath: "",
      });
    });

    it("should initialize with default animation settings", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result.current.profile.animations).toEqual({
        enabled: true,
        reducedMotion: false,
      });
    });
  });

  describe("Profile Management", () => {
    it("should add a new profile", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      let newProfile: ReturnType<typeof result.current.addProfile>;

      act(() => {
        newProfile = result.current.addProfile("Test Profile");
      });

      expect(result.current.profiles).toHaveLength(2);
      expect(newProfile!.name).toBe("Test Profile");
      expect(newProfile!.id).toBeTruthy();
      expect(newProfile!.id).not.toBe("default");
    });

    it("should switch between profiles", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      let profileId: string = "";

      act(() => {
        const newProfile = result.current.addProfile("Custom Profile");
        profileId = newProfile.id;
      });

      act(() => {
        result.current.setProfile(profileId!);
      });

      expect(result.current.profile.id).toBe(profileId);
      expect(result.current.profile.name).toBe("Custom Profile");
    });

    it("should delete a profile", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      let profileId: string;

      act(() => {
        const newProfile = result.current.addProfile("To Delete");
        profileId = newProfile.id;
      });

      expect(result.current.profiles).toHaveLength(2);

      act(() => {
        result.current.deleteProfile(profileId!);
      });

      expect(result.current.profiles).toHaveLength(1);
      expect(result.current.profiles.find((p) => p.id === profileId)).toBeUndefined();
    });

    it("should not delete the default profile", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      act(() => {
        result.current.deleteProfile("default");
      });

      expect(result.current.profiles).toHaveLength(1);
      expect(result.current.profiles[0].id).toBe("default");
    });

    it("should switch to default profile when deleting active profile", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      let profileId: string = "";

      act(() => {
        const newProfile = result.current.addProfile("Active Profile");
        profileId = newProfile.id;
      });

      act(() => {
        result.current.setProfile(profileId!);
      });

      expect(result.current.profile.id).toBe(profileId);

      act(() => {
        result.current.deleteProfile(profileId!);
      });

      expect(result.current.profile.id).toBe("default");
    });
  });

  describe("Theme Management", () => {
    it("should change theme", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      const originalThemeId = result.current.theme.id;

      // Find a different theme
      const differentThemeId = originalThemeId === "rave" ? "sunset" : "rave";

      act(() => {
        result.current.setTheme(differentThemeId);
      });

      expect(result.current.theme.id).toBe(differentThemeId);
      expect(result.current.profile.activeThemeId).toBe(differentThemeId);
    });

    it("should persist theme change in profile", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      act(() => {
        result.current.setTheme("sunset");
      });

      // Re-render to check persistence
      const { result: result2 } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result2.current.profile.activeThemeId).toBe("sunset");
    });

    it("should persist theme changes per profile", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      // Change default profile's theme
      act(() => {
        result.current.setTheme("sunset");
      });

      expect(result.current.profile.activeThemeId).toBe("sunset");

      // Create a new hook instance to verify persistence
      const { result: result2 } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result2.current.profile.activeThemeId).toBe("sunset");
      expect(result2.current.theme.id).toBe("sunset");
    });
  });

  describe("Smart Play Settings", () => {
    it("should update Smart Play settings", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      const newSettings = {
        enabled: false,
        duration: 10,
        timestamps: [30, 60, 120],
      };

      act(() => {
        result.current.updateSmartPlaySettings(newSettings);
      });

      expect(result.current.profile.smartPlay).toEqual(newSettings);
    });

    it("should persist Smart Play settings", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      const newSettings = {
        enabled: false,
        duration: 5,
        timestamps: [15, 30, 60],
      };

      act(() => {
        result.current.updateSmartPlaySettings(newSettings);
      });

      // Re-render to check persistence
      const { result: result2 } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result2.current.profile.smartPlay).toEqual(newSettings);
    });
  });

  describe("Edit Folder Settings", () => {
    it("should update edit folder settings", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      const newSettings = {
        enabled: true,
        folderPath: "/music/edit",
      };

      act(() => {
        result.current.updateEditFolderSettings(newSettings);
      });

      expect(result.current.profile.editFolder).toEqual(newSettings);
    });

    it("should persist edit folder settings", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      const newSettings = {
        enabled: true,
        folderPath: "/music/edits",
      };

      act(() => {
        result.current.updateEditFolderSettings(newSettings);
      });

      // Re-render to check persistence
      const { result: result2 } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result2.current.profile.editFolder).toEqual(newSettings);
    });
  });

  describe("Animation Settings", () => {
    it("should update animation settings", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      const newSettings = {
        enabled: false,
        reducedMotion: true,
      };

      act(() => {
        result.current.updateAnimationSettings(newSettings);
      });

      expect(result.current.profile.animations).toEqual(newSettings);
    });

    it("should persist animation settings", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      const newSettings = {
        enabled: false,
        reducedMotion: true,
      };

      act(() => {
        result.current.updateAnimationSettings(newSettings);
      });

      // Re-render to check persistence
      const { result: result2 } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result2.current.profile.animations).toEqual(newSettings);
    });
  });

  describe("localStorage Persistence", () => {
    it("should save profile settings to localStorage", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      act(() => {
        result.current.addProfile("Test Profile");
      });

      const saved = localStorage.getItem("vibe-machine-settings");
      expect(saved).toBeTruthy();

      const parsed = JSON.parse(saved!);
      expect(parsed.profiles).toHaveLength(2);
      expect(parsed.profiles[1].name).toBe("Test Profile");
    });

    it("should load profile settings from localStorage", () => {
      const settingsData = {
        activeProfileId: "custom",
        profiles: [
          {
            id: "custom",
            name: "Custom",
            activeThemeId: "sunset",
            smartPlay: { enabled: false, duration: 10, timestamps: [30] },
            editFolder: { enabled: true, folderPath: "/custom" },
            animations: { enabled: false, reducedMotion: true },
            createdAt: Date.now(),
          },
        ],
      };

      localStorage.setItem("vibe-machine-settings", JSON.stringify(settingsData));

      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result.current.profile.id).toBe("custom");
      expect(result.current.profile.name).toBe("Custom");
      expect(result.current.profile.smartPlay.enabled).toBe(false);
    });

    it("should handle corrupted localStorage data", () => {
      localStorage.setItem("vibe-machine-settings", "invalid json");

      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      // Should fall back to defaults
      expect(result.current.profile.id).toBe("default");
      expect(result.current.profiles).toHaveLength(1);
    });

    it("should migrate old profiles without new settings", () => {
      const oldSettingsData = {
        activeProfileId: "old",
        profiles: [
          {
            id: "old",
            name: "Old Profile",
            activeThemeId: "rave",
            createdAt: Date.now(),
            // Missing smartPlay, editFolder, and animations
          },
        ],
      };

      localStorage.setItem("vibe-machine-settings", JSON.stringify(oldSettingsData));

      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      expect(result.current.profile.smartPlay).toBeDefined();
      expect(result.current.profile.editFolder).toBeDefined();
      expect(result.current.profile.animations).toBeDefined();
    });
  });

  describe("Profile-Specific Settings", () => {
    it("should maintain different settings per profile", () => {
      const { result } = renderHook(() => useApp(), {
        wrapper: AppProvider,
      });

      // Update default profile settings
      act(() => {
        result.current.updateSmartPlaySettings({
          enabled: false,
          duration: 5,
          timestamps: [30],
        });
      });

      // Verify default profile was updated
      expect(result.current.profile.smartPlay).toEqual({
        enabled: false,
        duration: 5,
        timestamps: [30],
      });

      let profile2Id: string;

      // Create second profile (gets default settings from addProfile, not current profile)
      act(() => {
        const newProfile = result.current.addProfile("Profile 2");
        profile2Id = newProfile.id;
      });

      // Switch to second profile
      act(() => {
        result.current.setProfile(profile2Id!);
      });

      // Profile 2 should have addProfile's default settings
      expect(result.current.profile.smartPlay).toEqual({
        enabled: true,
        duration: 5,
        timestamps: [0, 60, 120, 180, 240, 300],
      });

      // Update profile 2's settings
      act(() => {
        result.current.updateSmartPlaySettings({
          enabled: true,
          duration: 10,
          timestamps: [60, 120],
        });
      });

      // Verify profile 2 was updated
      expect(result.current.profile.smartPlay).toEqual({
        enabled: true,
        duration: 10,
        timestamps: [60, 120],
      });

      // Switch back to default profile
      act(() => {
        result.current.setProfile("default");
      });

      // Verify default profile still has its own settings (unchanged)
      expect(result.current.profile.smartPlay).toEqual({
        enabled: false,
        duration: 5,
        timestamps: [30],
      });
    });
  });
});
