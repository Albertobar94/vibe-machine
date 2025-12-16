export interface Theme {
  id: string;
  name: string;
  description: string;
  colors: {
    bg: string;
    bgCard: string;
    bgCardRgb: string;
    bgOverlay: string;
    primary: string;
    primaryRgb: string;
    secondary: string;
    secondaryRgb: string;
    success: string;
    successRgb: string;
    danger: string;
    dangerRgb: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    borderLight: string;
  };
}

export const themes: Theme[] = [
  {
    id: "rave",
    name: "Rave",
    description: "Classic lime green on black",
    colors: {
      bg: "#000000",
      bgCard: "rgba(0, 0, 0, 0.7)",
      bgCardRgb: "0, 0, 0",
      bgOverlay: "rgba(0, 0, 0, 0.85)",
      primary: "#a3e635",
      primaryRgb: "163, 230, 53",
      secondary: "#71717a",
      secondaryRgb: "113, 113, 122",
      success: "#a3e635",
      successRgb: "163, 230, 53",
      danger: "#ef4444",
      dangerRgb: "239, 68, 68",
      text: "#ffffff",
      textSecondary: "#a3e635",
      textMuted: "#71717a",
      border: "#27272a",
      borderLight: "rgba(63, 63, 70, 0.5)",
    },
  },
  {
    id: "neon-pink",
    name: "Neon Pink",
    description: "Hot pink rave vibes",
    colors: {
      bg: "#0a0a0a",
      bgCard: "rgba(10, 10, 10, 0.8)",
      bgCardRgb: "10, 10, 10",
      bgOverlay: "rgba(10, 10, 10, 0.9)",
      primary: "#ec4899",
      primaryRgb: "236, 72, 153",
      secondary: "#6b7280",
      secondaryRgb: "107, 114, 128",
      success: "#22c55e",
      successRgb: "34, 197, 94",
      danger: "#ef4444",
      dangerRgb: "239, 68, 68",
      text: "#ffffff",
      textSecondary: "#ec4899",
      textMuted: "#9ca3af",
      border: "#1f2937",
      borderLight: "rgba(55, 65, 81, 0.5)",
    },
  },
  {
    id: "electric-blue",
    name: "Electric Blue",
    description: "Cyberpunk blue glow",
    colors: {
      bg: "#030712",
      bgCard: "rgba(3, 7, 18, 0.8)",
      bgCardRgb: "3, 7, 18",
      bgOverlay: "rgba(3, 7, 18, 0.9)",
      primary: "#3b82f6",
      primaryRgb: "59, 130, 246",
      secondary: "#64748b",
      secondaryRgb: "100, 116, 139",
      success: "#22c55e",
      successRgb: "34, 197, 94",
      danger: "#ef4444",
      dangerRgb: "239, 68, 68",
      text: "#f8fafc",
      textSecondary: "#60a5fa",
      textMuted: "#94a3b8",
      border: "#1e293b",
      borderLight: "rgba(51, 65, 85, 0.5)",
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    description: "Warm orange vibes",
    colors: {
      bg: "#0c0a09",
      bgCard: "rgba(12, 10, 9, 0.8)",
      bgCardRgb: "12, 10, 9",
      bgOverlay: "rgba(12, 10, 9, 0.9)",
      primary: "#f97316",
      primaryRgb: "249, 115, 22",
      secondary: "#78716c",
      secondaryRgb: "120, 113, 108",
      success: "#22c55e",
      successRgb: "34, 197, 94",
      danger: "#ef4444",
      dangerRgb: "239, 68, 68",
      text: "#fafaf9",
      textSecondary: "#fb923c",
      textMuted: "#a8a29e",
      border: "#292524",
      borderLight: "rgba(68, 64, 60, 0.5)",
    },
  },
  {
    id: "toxic",
    name: "Toxic",
    description: "Radioactive green glow",
    colors: {
      bg: "#020617",
      bgCard: "rgba(2, 6, 23, 0.8)",
      bgCardRgb: "2, 6, 23",
      bgOverlay: "rgba(2, 6, 23, 0.9)",
      primary: "#22c55e",
      primaryRgb: "34, 197, 94",
      secondary: "#475569",
      secondaryRgb: "71, 85, 105",
      success: "#22c55e",
      successRgb: "34, 197, 94",
      danger: "#ef4444",
      dangerRgb: "239, 68, 68",
      text: "#f8fafc",
      textSecondary: "#4ade80",
      textMuted: "#94a3b8",
      border: "#1e293b",
      borderLight: "rgba(51, 65, 85, 0.5)",
    },
  },
  {
    id: "purple-haze",
    name: "Purple Haze",
    description: "Deep purple aesthetic",
    colors: {
      bg: "#09090b",
      bgCard: "rgba(9, 9, 11, 0.8)",
      bgCardRgb: "9, 9, 11",
      bgOverlay: "rgba(9, 9, 11, 0.9)",
      primary: "#a855f7",
      primaryRgb: "168, 85, 247",
      secondary: "#71717a",
      secondaryRgb: "113, 113, 122",
      success: "#22c55e",
      successRgb: "34, 197, 94",
      danger: "#ef4444",
      dangerRgb: "239, 68, 68",
      text: "#fafafa",
      textSecondary: "#c084fc",
      textMuted: "#a1a1aa",
      border: "#27272a",
      borderLight: "rgba(63, 63, 70, 0.5)",
    },
  },
  {
    id: "monochrome",
    name: "Monochrome",
    description: "Clean black and white",
    colors: {
      bg: "#000000",
      bgCard: "rgba(0, 0, 0, 0.7)",
      bgCardRgb: "0, 0, 0",
      bgOverlay: "rgba(0, 0, 0, 0.85)",
      primary: "#ffffff",
      primaryRgb: "255, 255, 255",
      secondary: "#525252",
      secondaryRgb: "82, 82, 82",
      success: "#a3a3a3",
      successRgb: "163, 163, 163",
      danger: "#dc2626",
      dangerRgb: "220, 38, 38",
      text: "#ffffff",
      textSecondary: "#e5e5e5",
      textMuted: "#737373",
      border: "#262626",
      borderLight: "rgba(64, 64, 64, 0.5)",
    },
  },
];

export function getTheme(id: string): Theme {
  return themes.find((t) => t.id === id) || themes[0];
}

export function getThemeCssVariables(theme: Theme): Record<string, string> {
  return {
    "--theme-bg": theme.colors.bg,
    "--theme-bg-card": theme.colors.bgCard,
    "--theme-bg-card-rgb": theme.colors.bgCardRgb,
    "--theme-bg-overlay": theme.colors.bgOverlay,
    "--theme-primary": theme.colors.primary,
    "--theme-primary-rgb": theme.colors.primaryRgb,
    "--theme-secondary": theme.colors.secondary,
    "--theme-secondary-rgb": theme.colors.secondaryRgb,
    "--theme-success": theme.colors.success,
    "--theme-success-rgb": theme.colors.successRgb,
    "--theme-danger": theme.colors.danger,
    "--theme-danger-rgb": theme.colors.dangerRgb,
    "--theme-text": theme.colors.text,
    "--theme-text-secondary": theme.colors.textSecondary,
    "--theme-text-muted": theme.colors.textMuted,
    "--theme-border": theme.colors.border,
    "--theme-border-light": theme.colors.borderLight,
  };
}
