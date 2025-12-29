import { vi } from "vitest";

import type { HistoryEntry, HistoryStats, ScanResult, TrackMetadata } from "@/lib/types";

// Mock invoke function
export const mockInvoke = vi.fn();

// Default mock responses for Tauri commands
const defaultResponses: Record<string, unknown> = {
  scan_folder: {
    tracks: ["/test/track-1.mp3", "/test/track-2.mp3", "/test/track-3.mp3"],
    trackIds: ["mock-id-1", "mock-id-2", "mock-id-3"],
    ignored: 0,
    alreadyLiked: 0,
  } as ScanResult,

  get_track_metadata: {
    filepath: "/test/track.mp3",
    title: "Test Track",
    artist: "Test Artist",
    album: "Test Album",
    duration: 180,
    fileSize: 5000000,
    fileType: "mp3",
    hasArtwork: false,
  } as TrackMetadata,

  get_artwork: null,
  move_file: true,
  move_to_trash: true,
  db_mark_liked: undefined,
  db_is_liked: false,
  db_get_history: [] as HistoryEntry[],
  db_get_history_stats: { liked: 0, disliked: 0, skipped: 0 } as HistoryStats,
  db_clear_history: 0,
  db_remove_from_history: true,
  clear_cache: undefined,
  prefetch_tracks: 0,
  notify_track_changed: undefined,
  ensure_track_cached: undefined,
  remove_artwork: true,
  cache_track: "mock-track-id",
  get_smart_play_timestamps: [0, 30, 60, 90],
  validate_smart_play_settings: { valid: true },
  get_cache_metrics: {
    size: 0,
    capacity: 10,
    hitRate: 0,
    totalHits: 0,
    totalMisses: 0,
  },
  batch_move_files: { successful: [], failed: [] },
  batch_trash_files: { successful: [], failed: [] },
  get_history: [],
  get_history_stats: { liked: 0, disliked: 0, skipped: 0 },
  clear_history: undefined,
  remove_from_history: undefined,
};

// Custom response overrides (set per test)
let customResponses: Record<string, unknown> = {};

/**
 * Setup Tauri mocks with optional custom responses
 */
export function setupTauriMock(overrides?: Record<string, unknown>) {
  customResponses = overrides ?? {};

  mockInvoke.mockImplementation((command: string) => {
    if (command in customResponses) {
      const response = customResponses[command];
      if (response instanceof Error) {
        return Promise.reject(response);
      }
      return Promise.resolve(response);
    }
    if (command in defaultResponses) {
      return Promise.resolve(defaultResponses[command]);
    }
    console.warn(`Unknown Tauri command: ${command}`);
    return Promise.resolve(undefined);
  });
}

/**
 * Reset all mocks and custom responses
 */
export function resetTauriMock() {
  mockInvoke.mockReset();
  customResponses = {};
}

/**
 * Set a custom response for a specific command
 */
export function setMockResponse(command: string, response: unknown) {
  customResponses[command] = response;
}

/**
 * Get all calls made to a specific command
 */
export function getCommandCalls(command: string) {
  return mockInvoke.mock.calls.filter((call) => call[0] === command);
}

// Export mock module
vi.mock("@tauri-apps/api/tauri", () => ({
  invoke: mockInvoke,
}));
