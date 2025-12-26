"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

import { logger } from "./logger";
import { getTheme, getThemeCssVariables, Theme, themes } from "./themes";

// Profile types
/**
 * @deprecated Use preset-based SmartPlaySettings from features/player/types instead.
 * This simple timestamp-based version is kept for backwards compatibility with existing profiles.
 */
export interface SmartPlaySettings {
  enabled: boolean;
  duration: number; // seconds per clip
  timestamps: number[]; // array of timestamps in seconds
}

export interface EditFolderSettings {
  enabled: boolean;
  folderPath: string;
}

export interface AnimationSettings {
  enabled: boolean; // Master toggle for all animations
  reducedMotion: boolean; // Respect system reduced motion preference
}

export interface Profile {
  id: string;
  name: string;
  activeThemeId: string;
  smartPlay: SmartPlaySettings;
  editFolder: EditFolderSettings;
  animations: AnimationSettings;
  createdAt: number;
}

interface ProfileSettings {
  activeProfileId: string;
  profiles: Profile[];
}

const defaultAnimations: AnimationSettings = {
  enabled: true,
  reducedMotion: false,
};

const defaultProfile: Profile = {
  id: "default",
  name: "Default",
  activeThemeId: "rave",
  smartPlay: {
    enabled: true,
    duration: 8,
    timestamps: [45, 90, 180, 270], // 00:45, 01:30, 03:00, 04:30
  },
  editFolder: {
    enabled: false,
    folderPath: "",
  },
  animations: defaultAnimations,
  createdAt: Date.now(),
};

const defaultSettings: ProfileSettings = {
  activeProfileId: "default",
  profiles: [defaultProfile],
};

// Local storage keys
const STORAGE_KEY = "vibe-machine-settings";

const defaultSmartPlay: SmartPlaySettings = {
  enabled: true,
  duration: 8,
  timestamps: [45, 90, 180, 270], // 00:45, 01:30, 03:00, 04:30
};

function getProfileSettings(): ProfileSettings {
  if (typeof window === "undefined") return defaultSettings;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Ensure default profile exists
      if (!parsed.profiles?.length) {
        parsed.profiles = [defaultProfile];
      }
      if (!parsed.activeProfileId) {
        parsed.activeProfileId = "default";
      }
      // Migrate profiles that don't have smartPlay, editFolder, or animations settings
      parsed.profiles = parsed.profiles.map((p: Profile) => ({
        ...p,
        smartPlay: p.smartPlay || defaultSmartPlay,
        editFolder: p.editFolder || { enabled: false, folderPath: "" },
        animations: p.animations || defaultAnimations,
      }));
      return parsed;
    }
  } catch (e) {
    logger.error("settings", "Failed to load settings", { error: e });
  }
  return defaultSettings;
}

function saveProfileSettings(settings: ProfileSettings): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (e) {
    logger.error("settings", "Failed to save settings", { error: e });
  }
}

interface AppContextType {
  theme: Theme;
  profile: Profile;
  profiles: Profile[];
  setTheme: (themeId: string) => void;
  setProfile: (profileId: string) => void;
  addProfile: (name: string) => Profile;
  deleteProfile: (profileId: string) => void;
  updateSmartPlaySettings: (settings: SmartPlaySettings) => void;
  updateEditFolderSettings: (settings: EditFolderSettings) => void;
  updateAnimationSettings: (settings: AnimationSettings) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Initialize state with lazy initializers to avoid setState in effect
  const [currentProfile, setCurrentProfile] = useState<Profile>(() => {
    if (typeof window === "undefined") return defaultProfile;
    const settings = getProfileSettings();
    return settings.profiles.find((p) => p.id === settings.activeProfileId) || defaultProfile;
  });

  const [allProfiles, setAllProfiles] = useState<Profile[]>(() => {
    if (typeof window === "undefined") return [defaultProfile];
    const settings = getProfileSettings();
    return settings.profiles;
  });

  const [currentTheme, setCurrentTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return themes[0];
    const settings = getProfileSettings();
    const activeProfile =
      settings.profiles.find((p) => p.id === settings.activeProfileId) || defaultProfile;
    return getTheme(activeProfile.activeThemeId);
  });

  const applyTheme = useCallback((theme: Theme) => {
    const cssVariables = getThemeCssVariables(theme);
    for (const [key, value] of Object.entries(cssVariables)) {
      document.documentElement.style.setProperty(key, value);
    }
    // Also update body background directly
    document.body.style.backgroundColor = theme.colors.bg;
    document.body.style.color = theme.colors.text;
  }, []);

  // Apply theme on mount (DOM manipulation only, no state updates)
  useEffect(() => {
    applyTheme(currentTheme);
  }, [applyTheme, currentTheme]);

  const setTheme = useCallback(
    (themeId: string) => {
      const newTheme = getTheme(themeId);
      setCurrentTheme(newTheme);
      applyTheme(newTheme);

      // Update profile's theme and save
      const updatedProfile = { ...currentProfile, activeThemeId: themeId };
      setCurrentProfile(updatedProfile);

      const settings = getProfileSettings();
      const updatedProfiles = settings.profiles.map((p) =>
        p.id === updatedProfile.id ? updatedProfile : p
      );
      setAllProfiles(updatedProfiles);

      saveProfileSettings({
        ...settings,
        profiles: updatedProfiles,
      });
    },
    [currentProfile, applyTheme]
  );

  const setProfile = useCallback(
    (profileId: string) => {
      const settings = getProfileSettings();
      const newProfile = settings.profiles.find((p) => p.id === profileId) || defaultProfile;
      setCurrentProfile(newProfile);

      // Apply the profile's theme
      const profileTheme = getTheme(newProfile.activeThemeId);
      setCurrentTheme(profileTheme);
      applyTheme(profileTheme);

      saveProfileSettings({
        ...settings,
        activeProfileId: newProfile.id,
      });
    },
    [applyTheme]
  );

  const addProfile = useCallback(
    (name: string): Profile => {
      const newProfile: Profile = {
        id: `profile-${Date.now()}`,
        name,
        activeThemeId: currentTheme.id,
        smartPlay: {
          enabled: true,
          duration: 5,
          timestamps: [0, 60, 120, 180, 240, 300],
        },
        editFolder: {
          enabled: false,
          folderPath: "",
        },
        animations: defaultAnimations,
        createdAt: Date.now(),
      };

      const settings = getProfileSettings();
      const updatedProfiles = [...settings.profiles, newProfile];
      setAllProfiles(updatedProfiles);

      saveProfileSettings({
        ...settings,
        profiles: updatedProfiles,
      });

      return newProfile;
    },
    [currentTheme.id]
  );

  const updateSmartPlaySettings = useCallback(
    (smartPlaySettings: SmartPlaySettings) => {
      const updatedProfile = { ...currentProfile, smartPlay: smartPlaySettings };
      setCurrentProfile(updatedProfile);

      const settings = getProfileSettings();
      const updatedProfiles = settings.profiles.map((p) =>
        p.id === updatedProfile.id ? updatedProfile : p
      );
      setAllProfiles(updatedProfiles);

      saveProfileSettings({
        ...settings,
        profiles: updatedProfiles,
      });
    },
    [currentProfile]
  );

  const updateEditFolderSettings = useCallback(
    (editFolderSettings: EditFolderSettings) => {
      const updatedProfile = { ...currentProfile, editFolder: editFolderSettings };
      setCurrentProfile(updatedProfile);

      const settings = getProfileSettings();
      const updatedProfiles = settings.profiles.map((p) =>
        p.id === updatedProfile.id ? updatedProfile : p
      );
      setAllProfiles(updatedProfiles);

      saveProfileSettings({
        ...settings,
        profiles: updatedProfiles,
      });
    },
    [currentProfile]
  );

  const updateAnimationSettings = useCallback(
    (animationSettings: AnimationSettings) => {
      const updatedProfile = { ...currentProfile, animations: animationSettings };
      setCurrentProfile(updatedProfile);

      const settings = getProfileSettings();
      const updatedProfiles = settings.profiles.map((p) =>
        p.id === updatedProfile.id ? updatedProfile : p
      );
      setAllProfiles(updatedProfiles);

      saveProfileSettings({
        ...settings,
        profiles: updatedProfiles,
      });
    },
    [currentProfile]
  );

  const deleteProfile = useCallback(
    (profileId: string) => {
      if (profileId === "default") return; // Can't delete default profile

      const settings = getProfileSettings();
      const updatedProfiles = settings.profiles.filter((p) => p.id !== profileId);
      setAllProfiles(updatedProfiles);

      // If deleting the active profile, switch to default
      const newActiveId =
        settings.activeProfileId === profileId ? "default" : settings.activeProfileId;

      saveProfileSettings({
        activeProfileId: newActiveId,
        profiles: updatedProfiles,
      });

      if (settings.activeProfileId === profileId) {
        setProfile("default");
      }
    },
    [setProfile]
  );

  return (
    <AppContext.Provider
      value={{
        theme: currentTheme,
        profile: currentProfile,
        profiles: allProfiles,
        setTheme,
        setProfile,
        addProfile,
        deleteProfile,
        updateSmartPlaySettings,
        updateEditFolderSettings,
        updateAnimationSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
}
