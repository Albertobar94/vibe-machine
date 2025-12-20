// Settings types

export interface Settings {
  themeId: string;
  profileId: string;
  smartPlayEnabled: boolean;
  animationsEnabled: boolean;
  reducedMotion: boolean;
}

export interface Theme {
  id: string;
  name: string;
  description: string;
  colors: ThemeColors;
}

export interface ThemeColors {
  primary: string;
  primaryRgb: string;
  secondary: string;
  secondaryRgb: string;
  success: string;
  successRgb: string;
  danger: string;
  dangerRgb: string;
  bg: string;
  bgCard: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
}

export interface Profile {
  id: string;
  name: string;
  createdAt: string;
  themeId: string;
  smartPlay?: SmartPlaySettings;
  editFolder?: EditFolderSettings;
}

export interface SmartPlaySettings {
  enabled: boolean;
  duration: number;
  timestamps: number[];
}

export interface EditFolderSettings {
  enabled: boolean;
  folderPath: string;
}

export const DEFAULT_SETTINGS: Settings = {
  themeId: "rave",
  profileId: "default",
  smartPlayEnabled: true,
  animationsEnabled: true,
  reducedMotion: false,
};
