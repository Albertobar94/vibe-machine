import { SmartPlayPreset } from "@/features/player/types";

export const mockCustomPreset: SmartPlayPreset = {
  id: "custom-test-123",
  name: "Test Preset",
  description: "A test preset",
  duration: 10,
  timestamps: [30, 60, 120],
  isBuiltIn: false,
};

export const mockBuiltInPreset: SmartPlayPreset = {
  id: "standard",
  name: "Standard",
  description: "General use, 4-5 min tracks",
  duration: 8,
  timestamps: [45, 90, 180, 270],
  isBuiltIn: true,
};
