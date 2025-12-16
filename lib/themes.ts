export interface ThemeColors {
  // Background
  bg: string;
  bgCard: string;
  bgCardRgb: string;
  bgOverlay: string;

  // Primary accent
  primary: string;
  primaryRgb: string;

  // Secondary accent
  secondary: string;
  secondaryRgb: string;

  // Status colors
  success: string;
  successRgb: string;
  danger: string;
  dangerRgb: string;

  // Text
  text: string;
  textSecondary: string;
  textMuted: string;

  // Border
  border: string;
  borderLight: string;
}

export interface Theme {
  id: string;
  name: string;
  colors: ThemeColors;
}

export const themes: Theme[] = [
  {
    id: "rave",
    name: "Rave",
    colors: {
      bg: "#000000",
      bgCard: "rgba(0, 0, 0, 0.7)",
      bgCardRgb: "0, 0, 0",
      bgOverlay: "rgba(0, 0, 0, 0.85)",
      primary: "#a3e635", // lime-400
      primaryRgb: "163, 230, 53",
      secondary: "#71717a", // zinc-500
      secondaryRgb: "113, 113, 122",
      success: "#a3e635", // lime-400
      successRgb: "163, 230, 53",
      danger: "#ef4444", // red-500
      dangerRgb: "239, 68, 68",
      text: "#ffffff",
      textSecondary: "#a3e635", // lime-400
      textMuted: "#71717a", // zinc-500
      border: "#27272a", // zinc-800
      borderLight: "rgba(63, 63, 70, 0.5)", // zinc-700/50
    },
  },
  {
    id: "purple-haze",
    name: "Purple Haze",
    colors: {
      bg: "#020617", // slate-950
      bgCard: "rgba(0, 0, 0, 0.5)",
      bgCardRgb: "0, 0, 0",
      bgOverlay: "rgba(0, 0, 0, 0.75)",
      primary: "#a855f7", // purple-500
      primaryRgb: "168, 85, 247",
      secondary: "#8b5cf6", // violet-500
      secondaryRgb: "139, 92, 246",
      success: "#34d399", // emerald-400
      successRgb: "52, 211, 153",
      danger: "#ef4444", // red-500
      dangerRgb: "239, 68, 68",
      text: "#ffffff",
      textSecondary: "#d8b4fe", // purple-300
      textMuted: "#94a3b8", // slate-400
      border: "#1e293b", // slate-800
      borderLight: "rgba(168, 85, 247, 0.2)", // purple-500/20
    },
  },
  {
    id: "neon-blue",
    name: "Neon Blue",
    colors: {
      bg: "#020617", // slate-950
      bgCard: "rgba(15, 23, 42, 0.7)",
      bgCardRgb: "15, 23, 42",
      bgOverlay: "rgba(15, 23, 42, 0.85)",
      primary: "#22d3ee", // cyan-400
      primaryRgb: "34, 211, 238",
      secondary: "#3b82f6", // blue-500
      secondaryRgb: "59, 130, 246",
      success: "#2dd4bf", // teal-400
      successRgb: "45, 212, 191",
      danger: "#f97316", // orange-500
      dangerRgb: "249, 115, 22",
      text: "#ffffff",
      textSecondary: "#67e8f9", // cyan-300
      textMuted: "#94a3b8", // slate-400
      border: "#334155", // slate-700
      borderLight: "rgba(34, 211, 238, 0.2)", // cyan-500/20
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    colors: {
      bg: "#09090b", // zinc-950
      bgCard: "rgba(24, 24, 27, 0.7)",
      bgCardRgb: "24, 24, 27",
      bgOverlay: "rgba(24, 24, 27, 0.85)",
      primary: "#fb923c", // orange-400
      primaryRgb: "251, 146, 60",
      secondary: "#f59e0b", // amber-500
      secondaryRgb: "245, 158, 11",
      success: "#4ade80", // green-400
      successRgb: "74, 222, 128",
      danger: "#ef4444", // red-500
      dangerRgb: "239, 68, 68",
      text: "#ffffff",
      textSecondary: "#fdba74", // orange-300
      textMuted: "#a1a1aa", // zinc-400
      border: "#27272a", // zinc-800
      borderLight: "rgba(251, 146, 60, 0.2)", // orange-500/20
    },
  },
  {
    id: "monochrome",
    name: "Monochrome",
    colors: {
      bg: "#000000",
      bgCard: "rgba(24, 24, 27, 0.6)",
      bgCardRgb: "24, 24, 27",
      bgOverlay: "rgba(0, 0, 0, 0.85)",
      primary: "#ffffff",
      primaryRgb: "255, 255, 255",
      secondary: "#a1a1aa", // zinc-400
      secondaryRgb: "161, 161, 170",
      success: "#ffffff",
      successRgb: "255, 255, 255",
      danger: "#a1a1aa", // zinc-400
      dangerRgb: "161, 161, 170",
      text: "#ffffff",
      textSecondary: "#d4d4d8", // zinc-300
      textMuted: "#71717a", // zinc-500
      border: "#27272a", // zinc-800
      borderLight: "rgba(63, 63, 70, 0.5)", // zinc-700/50
    },
  },
];

export const defaultTheme = themes[0];

export function getTheme(id: string): Theme {
  return themes.find((t) => t.id === id) || defaultTheme;
}

// Apply theme CSS variables to document
export function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;

  const root = document.documentElement;
  const c = theme.colors;

  root.style.setProperty("--theme-bg", c.bg);
  root.style.setProperty("--theme-bg-card", c.bgCard);
  root.style.setProperty("--theme-bg-card-rgb", c.bgCardRgb);
  root.style.setProperty("--theme-bg-overlay", c.bgOverlay);
  root.style.setProperty("--theme-primary", c.primary);
  root.style.setProperty("--theme-primary-rgb", c.primaryRgb);
  root.style.setProperty("--theme-secondary", c.secondary);
  root.style.setProperty("--theme-secondary-rgb", c.secondaryRgb);
  root.style.setProperty("--theme-success", c.success);
  root.style.setProperty("--theme-success-rgb", c.successRgb);
  root.style.setProperty("--theme-danger", c.danger);
  root.style.setProperty("--theme-danger-rgb", c.dangerRgb);
  root.style.setProperty("--theme-text", c.text);
  root.style.setProperty("--theme-text-secondary", c.textSecondary);
  root.style.setProperty("--theme-text-muted", c.textMuted);
  root.style.setProperty("--theme-border", c.border);
  root.style.setProperty("--theme-border-light", c.borderLight);
}
