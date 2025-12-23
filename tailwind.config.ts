import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Theme colors - dynamic via CSS variables
        theme: {
          bg: "var(--theme-bg)",
          "bg-card": "var(--theme-bg-card)",
          "bg-overlay": "var(--theme-bg-overlay)",
          primary: "var(--theme-primary)",
          secondary: "var(--theme-secondary)",
          success: "var(--theme-success)",
          danger: "var(--theme-danger)",
          text: "var(--theme-text)",
          "text-secondary": "var(--theme-text-secondary)",
          "text-muted": "var(--theme-text-muted)",
          border: "var(--theme-border)",
          "border-light": "var(--theme-border-light)",
        },
      },
      // Theme RGB values for opacity support
      backgroundColor: {
        "theme-primary": "rgb(var(--theme-primary-rgb) / <alpha-value>)",
        "theme-secondary": "rgb(var(--theme-secondary-rgb) / <alpha-value>)",
        "theme-success": "rgb(var(--theme-success-rgb) / <alpha-value>)",
        "theme-danger": "rgb(var(--theme-danger-rgb) / <alpha-value>)",
        "theme-card": "rgb(var(--theme-bg-card-rgb) / <alpha-value>)",
      },
      textColor: {
        "theme-primary": "var(--theme-primary)",
        "theme-secondary-color": "var(--theme-text-secondary)",
        "theme-muted": "var(--theme-text-muted)",
        "theme-base": "var(--theme-text)",
        "theme-success": "var(--theme-success)",
        "theme-danger": "var(--theme-danger)",
      },
      borderColor: {
        "theme-default": "var(--theme-border)",
        "theme-light": "var(--theme-border-light)",
        "theme-primary": "var(--theme-primary)",
      },
      boxShadowColor: {
        "theme-primary": "rgb(var(--theme-primary-rgb) / <alpha-value>)",
        "theme-success": "rgb(var(--theme-success-rgb) / <alpha-value>)",
        "theme-danger": "rgb(var(--theme-danger-rgb) / <alpha-value>)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "slide-in": {
          "0%": { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "scale-in": {
          "0%": { transform: "scale(0.9)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "focus-ring-pulse": {
          "0%, 100%": { boxShadow: "0 0 0 2px rgba(var(--theme-primary-rgb), 0.5)" },
          "50%": { boxShadow: "0 0 0 4px rgba(var(--theme-primary-rgb), 0.3)" },
        },
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "slide-in": "slide-in 0.3s ease-out",
        "fade-in": "fade-in 0.2s ease-out",
        "scale-in": "scale-in 0.2s ease-out",
        "focus-ring-pulse": "focus-ring-pulse 2s ease-in-out infinite",
        shimmer: "shimmer 2s ease-in-out infinite",
      },
      // Focus ring transition duration
      transitionDuration: {
        focus: "150ms",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    // Custom theme utilities plugin
    plugin(function ({ addUtilities }) {
      addUtilities({
        // Background utilities with theme CSS variables
        ".bg-theme": {
          "background-color": "var(--theme-bg)",
        },
        ".bg-theme-card": {
          "background-color": "var(--theme-bg-card)",
        },
        ".bg-theme-overlay": {
          "background-color": "var(--theme-bg-overlay)",
        },
        ".bg-theme-primary-solid": {
          "background-color": "var(--theme-primary)",
        },
        ".bg-theme-secondary-solid": {
          "background-color": "var(--theme-secondary)",
        },
        ".bg-theme-success-solid": {
          "background-color": "var(--theme-success)",
        },
        ".bg-theme-danger-solid": {
          "background-color": "var(--theme-danger)",
        },
        // Theme primary with opacity
        ".bg-theme-primary-8": {
          "background-color": "rgba(var(--theme-primary-rgb), 0.08)",
        },
        ".bg-theme-primary-10": {
          "background-color": "rgba(var(--theme-primary-rgb), 0.1)",
        },
        ".bg-theme-primary-15": {
          "background-color": "rgba(var(--theme-primary-rgb), 0.15)",
        },
        ".bg-theme-primary-20": {
          "background-color": "rgba(var(--theme-primary-rgb), 0.2)",
        },
        ".bg-theme-primary-30": {
          "background-color": "rgba(var(--theme-primary-rgb), 0.3)",
        },
        // Text utilities
        ".text-theme": {
          color: "var(--theme-text)",
        },
        ".text-theme-primary": {
          color: "var(--theme-primary)",
        },
        ".text-theme-secondary": {
          color: "var(--theme-text-secondary)",
        },
        ".text-theme-muted": {
          color: "var(--theme-text-muted)",
        },
        ".text-theme-success": {
          color: "var(--theme-success)",
        },
        ".text-theme-danger": {
          color: "var(--theme-danger)",
        },
        // Border utilities
        ".border-theme": {
          "border-color": "var(--theme-border)",
        },
        ".border-theme-light": {
          "border-color": "var(--theme-border-light)",
        },
        ".border-theme-primary": {
          "border-color": "var(--theme-primary)",
        },
        ".border-theme-primary-20": {
          "border-color": "rgba(var(--theme-primary-rgb), 0.2)",
        },
        // Shadow utilities
        ".shadow-theme-primary": {
          "box-shadow": "0 10px 15px -3px rgba(var(--theme-primary-rgb), 0.3)",
        },
        ".shadow-theme-primary-md": {
          "box-shadow": "0 8px 20px rgba(var(--theme-primary-rgb), 0.4)",
        },
        ".shadow-theme-primary-featured": {
          "box-shadow":
            "0 10px 30px rgba(var(--theme-primary-rgb), 0.5), 0 0 40px rgba(var(--theme-primary-rgb), 0.3)",
        },
        ".shadow-theme-success": {
          "box-shadow": "0 10px 15px -3px rgba(var(--theme-success-rgb), 0.4)",
        },
        ".shadow-theme-danger": {
          "box-shadow": "0 10px 15px -3px rgba(var(--theme-danger-rgb), 0.3)",
        },
        // Ring utilities
        ".ring-theme-primary": {
          "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
        },
        // Gradient utilities
        ".bg-gradient-to-t-theme": {
          background: "linear-gradient(to top, var(--theme-bg) 60%, transparent)",
        },
        ".bg-gradient-theme-primary": {
          background:
            "linear-gradient(to bottom right, var(--theme-primary), color-mix(in srgb, var(--theme-primary) 70%, black))",
        },
        // Success/Danger background with opacity
        ".bg-theme-success-10": {
          "background-color": "rgba(var(--theme-success-rgb), 0.1)",
        },
        ".bg-theme-success-15": {
          "background-color": "rgba(var(--theme-success-rgb), 0.15)",
        },
        ".bg-theme-danger-10": {
          "background-color": "rgba(var(--theme-danger-rgb), 0.1)",
        },
        ".bg-theme-danger-15": {
          "background-color": "rgba(var(--theme-danger-rgb), 0.15)",
        },
        // Border with opacity
        ".border-theme-primary-30": {
          "border-color": "rgba(var(--theme-primary-rgb), 0.3)",
        },
        ".border-theme-success-20": {
          "border-color": "rgba(var(--theme-success-rgb), 0.2)",
        },
        ".border-theme-success-30": {
          "border-color": "rgba(var(--theme-success-rgb), 0.3)",
        },
        ".border-theme-danger-30": {
          "border-color": "rgba(var(--theme-danger-rgb), 0.3)",
        },
        // Backdrop blur with dark overlay
        ".backdrop-modal": {
          "background-color": "rgba(0, 0, 0, 0.75)",
          "backdrop-filter": "blur(12px)",
          "-webkit-backdrop-filter": "blur(12px)",
        },
        // Radial gradient glow effect
        ".bg-radial-glow-primary": {
          background:
            "radial-gradient(circle at center, rgba(var(--theme-primary-rgb), 0.3), transparent)",
        },
      });
    }),
  ],
} satisfies Config;

export default config;
