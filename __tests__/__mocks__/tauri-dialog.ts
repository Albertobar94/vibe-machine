import { vi } from "vitest";

// Mock open function for folder dialogs
export const mockOpen = vi.fn();

// Default folder path
let _defaultPath: string | null = "/test/source";

/**
 * Setup dialog mock with a default return value
 */
export function setupDialogMock(path: string | null = "/test/source") {
  _defaultPath = path;
  mockOpen.mockResolvedValue(path);
}

/**
 * Setup dialog mock to return different paths on each call
 */
export function setupDialogMockSequence(paths: (string | null)[]) {
  let callIndex = 0;
  mockOpen.mockImplementation(() => {
    const path = paths[callIndex] ?? paths[paths.length - 1];
    callIndex++;
    return Promise.resolve(path);
  });
}

/**
 * Setup dialog mock to reject with an error
 */
export function setupDialogMockError(error: Error) {
  mockOpen.mockRejectedValue(error);
}

/**
 * Reset dialog mock
 */
export function resetDialogMock() {
  mockOpen.mockReset();
  _defaultPath = "/test/source";
}

/**
 * Get number of times dialog was opened
 */
export function getDialogOpenCount() {
  return mockOpen.mock.calls.length;
}

// Export mock module
vi.mock("@tauri-apps/api/dialog", () => ({
  open: mockOpen,
}));
