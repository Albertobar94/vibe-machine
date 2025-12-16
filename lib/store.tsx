"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { Theme, getTheme, defaultTheme, applyTheme } from "./themes";
import {
  Profile,
  getActiveProfile,
  getProfileSettings,
  saveProfileSettings,
  setActiveProfile,
} from "./profiles";

interface AppState {
  theme: Theme;
  profile: Profile;
  setTheme: (themeId: string) => void;
  setProfile: (profileId: string) => void;
  updateCurrentProfile: (updates: Partial<Profile>) => void;
}

const AppContext = createContext<AppState | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(defaultTheme);
  const [profile, setProfileState] = useState<Profile>(() => ({
    id: "default",
    name: "Default",
    themeId: "rave",
    createdAt: Date.now(),
    lastUsed: Date.now(),
  }));
  const [mounted, setMounted] = useState(false);

  // Load initial state from localStorage and apply theme
  useEffect(() => {
    const activeProfile = getActiveProfile();
    const activeTheme = getTheme(activeProfile.themeId);
    setProfileState(activeProfile);
    setThemeState(activeTheme);
    applyTheme(activeTheme);
    setMounted(true);
  }, []);

  const setTheme = (themeId: string) => {
    const newTheme = getTheme(themeId);
    setThemeState(newTheme);
    applyTheme(newTheme);

    // Also update profile's theme preference
    const settings = getProfileSettings();
    const profileIndex = settings.profiles.findIndex((p) => p.id === profile.id);
    if (profileIndex !== -1) {
      settings.profiles[profileIndex].themeId = themeId;
      saveProfileSettings(settings);
      setProfileState({ ...profile, themeId });
    }
  };

  const setProfile = (profileId: string) => {
    setActiveProfile(profileId);
    const newProfile = getActiveProfile();
    const newTheme = getTheme(newProfile.themeId);
    setProfileState(newProfile);
    setThemeState(newTheme);
    applyTheme(newTheme);
  };

  const updateCurrentProfile = (updates: Partial<Profile>) => {
    const settings = getProfileSettings();
    const profileIndex = settings.profiles.findIndex((p) => p.id === profile.id);
    if (profileIndex !== -1) {
      const updatedProfile = { ...settings.profiles[profileIndex], ...updates };
      settings.profiles[profileIndex] = updatedProfile;
      saveProfileSettings(settings);
      setProfileState(updatedProfile);

      if (updates.themeId) {
        const newTheme = getTheme(updates.themeId);
        setThemeState(newTheme);
        applyTheme(newTheme);
      }
    }
  };

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <AppContext.Provider
        value={{
          theme: defaultTheme,
          profile: {
            id: "default",
            name: "Default",
            themeId: "rave",
            createdAt: Date.now(),
            lastUsed: Date.now(),
          },
          setTheme: () => {},
          setProfile: () => {},
          updateCurrentProfile: () => {},
        }}
      >
        {children}
      </AppContext.Provider>
    );
  }

  return (
    <AppContext.Provider value={{ theme, profile, setTheme, setProfile, updateCurrentProfile }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
}
