import js from "@eslint/js";
import next from "@next/eslint-plugin-next";
import prettier from "eslint-config-prettier";
import importPlugin from "eslint-plugin-import";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import tseslint from "typescript-eslint";

// Feature boundary restrictions - prevents cross-feature imports
const featureBoundaryZones = [
  {
    target: "./features/player",
    from: "./features/session",
    message:
      "Player feature cannot import from Session feature. Use shared types or lift state up.",
  },
  {
    target: "./features/player",
    from: "./features/file-operations",
    message:
      "Player feature cannot import from File Operations feature. Use events or shared types.",
  },
  {
    target: "./features/player",
    from: "./features/settings",
    message: "Player feature cannot import from Settings feature. Use shared hooks or context.",
  },
  {
    target: "./features/session",
    from: "./features/player",
    message:
      "Session feature cannot import from Player feature. Use shared types or lift state up.",
  },
  {
    target: "./features/session",
    from: "./features/file-operations",
    message:
      "Session feature cannot import from File Operations feature. Use events or shared types.",
  },
  {
    target: "./features/session",
    from: "./features/settings",
    message: "Session feature cannot import from Settings feature. Use shared hooks or context.",
  },
  {
    target: "./features/file-operations",
    from: "./features/player",
    message:
      "File Operations feature cannot import from Player feature. Use events or shared types.",
  },
  {
    target: "./features/file-operations",
    from: "./features/session",
    message:
      "File Operations feature cannot import from Session feature. Use events or shared types.",
  },
  {
    target: "./features/file-operations",
    from: "./features/settings",
    message:
      "File Operations feature cannot import from Settings feature. Use shared hooks or context.",
  },
  {
    target: "./features/settings",
    from: "./features/player",
    message: "Settings feature cannot import from Player feature. Use shared types.",
  },
  {
    target: "./features/settings",
    from: "./features/session",
    message: "Settings feature cannot import from Session feature. Use shared types.",
  },
  {
    target: "./features/settings",
    from: "./features/file-operations",
    message: "Settings feature cannot import from File Operations feature. Use shared types.",
  },
];

export default tseslint.config(
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "out/**",
      "src-tauri/**",
      "playwright-report/**",
      "test-results/**",
      "*.config.js",
      "*.config.mjs",
      "*.config.ts",
      "next-env.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx,js,jsx}"],
    plugins: {
      react,
      "react-hooks": reactHooks,
      "@next/next": next,
      "simple-import-sort": simpleImportSort,
      import: importPlugin,
    },
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    settings: {
      react: {
        version: "detect",
      },
      "import/resolver": {
        typescript: {
          alwaysTryTypes: true,
        },
      },
    },
    rules: {
      // React rules
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react/no-unescaped-entities": "off",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",

      // Next.js rules
      ...next.configs.recommended.rules,
      ...next.configs["core-web-vitals"].rules,
      "@next/next/no-img-element": "off",

      // Import sorting
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",

      // Feature boundary restrictions
      "import/no-restricted-paths": ["error", { zones: featureBoundaryZones }],

      // TypeScript
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  prettier
);
