import { invoke } from "@tauri-apps/api/tauri";

export interface Profile {
  id: string;
  name: string;
  themeId: string;
  createdAt: number;
  lastUsed: number;
}

export interface ProfileSettings {
  activeProfileId: string;
  profiles: Profile[];
}

const STORAGE_KEY = "vibe_machine_profiles";

// Get settings from localStorage (frontend storage)
export function getProfileSettings(): ProfileSettings {
  if (typeof window === "undefined") {
    return { activeProfileId: "default", profiles: [createDefaultProfile()] };
  }

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return { activeProfileId: "default", profiles: [createDefaultProfile()] };
    }
  }

  const defaultSettings = {
    activeProfileId: "default",
    profiles: [createDefaultProfile()],
  };
  saveProfileSettings(defaultSettings);
  return defaultSettings;
}

export function saveProfileSettings(settings: ProfileSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function createDefaultProfile(): Profile {
  return {
    id: "default",
    name: "Default",
    themeId: "rave",
    createdAt: Date.now(),
    lastUsed: Date.now(),
  };
}

export function createProfile(name: string, themeId: string = "rave"): Profile {
  return {
    id: `profile_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
    name,
    themeId,
    createdAt: Date.now(),
    lastUsed: Date.now(),
  };
}

export function getActiveProfile(): Profile {
  const settings = getProfileSettings();
  return (
    settings.profiles.find((p) => p.id === settings.activeProfileId) ||
    settings.profiles[0] ||
    createDefaultProfile()
  );
}

export function setActiveProfile(profileId: string): void {
  const settings = getProfileSettings();
  settings.activeProfileId = profileId;

  // Update last used
  const profile = settings.profiles.find((p) => p.id === profileId);
  if (profile) {
    profile.lastUsed = Date.now();
  }

  saveProfileSettings(settings);
}

export function addProfile(profile: Profile): void {
  const settings = getProfileSettings();
  settings.profiles.push(profile);
  saveProfileSettings(settings);
}

export function updateProfile(profileId: string, updates: Partial<Profile>): void {
  const settings = getProfileSettings();
  const index = settings.profiles.findIndex((p) => p.id === profileId);
  if (index !== -1) {
    settings.profiles[index] = { ...settings.profiles[index], ...updates };
    saveProfileSettings(settings);
  }
}

export function deleteProfile(profileId: string): void {
  const settings = getProfileSettings();

  // Don't delete the last profile
  if (settings.profiles.length <= 1) return;

  settings.profiles = settings.profiles.filter((p) => p.id !== profileId);

  // If we deleted the active profile, switch to the first one
  if (settings.activeProfileId === profileId) {
    settings.activeProfileId = settings.profiles[0].id;
  }

  saveProfileSettings(settings);
}

// Clear history for a specific profile (calls Tauri backend)
export async function clearProfileHistory(profileId: string): Promise<void> {
  try {
    await invoke("clear_history", { profileId });
  } catch (error) {
    console.error("Error clearing history:", error);
  }
}

