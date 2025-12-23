import { vi } from "vitest";

export const mockTauriCommands = {
  scan_folder: vi.fn(),
  get_track_metadata: vi.fn(),
  get_artwork: vi.fn(),
  move_file: vi.fn(),
  move_to_trash: vi.fn(),
  mark_liked: vi.fn(),
  is_liked: vi.fn(),
  batch_move_files: vi.fn(),
  batch_trash_files: vi.fn(),
  get_history: vi.fn(),
  get_history_stats: vi.fn(),
  clear_history: vi.fn(),
  remove_from_history: vi.fn(),
};

export function setupTauriMocks() {
  // Mock is already set up in vitest.setup.ts
  // This function can be used to reset mocks between tests
  Object.values(mockTauriCommands).forEach((mock) => mock.mockReset());
}

export function mockScanFolder(
  tracks: string[],
  options?: { ignored?: number; alreadyLiked?: number }
) {
  mockTauriCommands.scan_folder.mockResolvedValue({
    tracks,
    ignored: options?.ignored ?? 0,
    alreadyLiked: options?.alreadyLiked ?? 0,
  });
}

export function mockTrackMetadata(metadata: Partial<Record<string, unknown>>) {
  const defaultMetadata = {
    filepath: "/test/track.mp3",
    title: "Test Track",
    artist: "Test Artist",
    album: "Test Album",
    duration: 180,
    fileSize: 5000000,
    fileType: "mp3",
    hasArtwork: false,
    ...metadata,
  };
  mockTauriCommands.get_track_metadata.mockResolvedValue(defaultMetadata);
  return defaultMetadata;
}

export function mockArtwork(base64Data: string | null = null) {
  mockTauriCommands.get_artwork.mockResolvedValue(base64Data);
}
