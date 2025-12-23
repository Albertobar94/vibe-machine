import "@testing-library/jest-dom/vitest";
import "@testing-library/react";

import { vi } from "vitest";

import { mockTauriCommands } from "./__tests__/utils/mock-tauri";

// Mock Tauri API for tests - wire up to mockTauriCommands
vi.mock("@tauri-apps/api/tauri", () => ({
  invoke: vi.fn((cmd: string, args?: Record<string, unknown>) => {
    const commandMap: Record<string, ReturnType<typeof vi.fn>> = {
      scan_folder: mockTauriCommands.scan_folder,
      get_track_metadata: mockTauriCommands.get_track_metadata,
      get_artwork: mockTauriCommands.get_artwork,
      move_file: mockTauriCommands.move_file,
      move_to_trash: mockTauriCommands.move_to_trash,
      mark_liked: mockTauriCommands.mark_liked,
      is_liked: mockTauriCommands.is_liked,
      batch_move_files: mockTauriCommands.batch_move_files,
      batch_trash_files: mockTauriCommands.batch_trash_files,
      get_history: mockTauriCommands.get_history,
      get_history_stats: mockTauriCommands.get_history_stats,
      clear_history: mockTauriCommands.clear_history,
      remove_from_history: mockTauriCommands.remove_from_history,
    };
    const mock = commandMap[cmd];
    if (mock) {
      return mock(args);
    }
    return Promise.reject(new Error(`Unknown command: ${cmd}`));
  }),
}));

vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn(() => Promise.resolve(() => {})),
  emit: vi.fn(),
}));

vi.mock("@tauri-apps/api/dialog", () => ({
  open: vi.fn(),
}));

// Mock window.matchMedia for responsive components
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
