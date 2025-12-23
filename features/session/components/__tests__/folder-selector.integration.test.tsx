import { fireEvent, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { render } from "@/__tests__/utils/test-utils";
import * as folderHistory from "@/lib/folder-history";
import * as tauri from "@/lib/tauri";

import { FolderSelector } from "../folder-selector";

vi.mock("@/lib/tauri", () => ({
  selectFolder: vi.fn(),
}));

describe("Folder Selector - Integration Tests", () => {
  const mockOnStart = vi.fn();

  beforeEach(() => {
    // Clear localStorage
    localStorage.clear();

    // Reset all mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("should show recent folders dropdown when history exists", async () => {
    // Add some history
    folderHistory.addSourceFolder("/path/to/recent1");
    folderHistory.addSourceFolder("/path/to/recent2");

    render(<FolderSelector onStart={mockOnStart} />);

    // Wait for hydration
    await waitFor(() => {
      const dropdown = screen.getByText(/recent folders \(2\)/i);
      expect(dropdown).toBeInTheDocument();
    });
  });

  it("should populate input when clicking recent folder", async () => {
    folderHistory.addSourceFolder("/path/to/recent");

    render(<FolderSelector onStart={mockOnStart} />);

    await waitFor(() => {
      expect(screen.getByTestId("recent-sources-toggle")).toBeInTheDocument();
    });

    // Open dropdown
    const dropdownToggle = screen.getByTestId("recent-sources-toggle");
    fireEvent.click(dropdownToggle);

    // Wait for dropdown to appear and click on recent folder
    await waitFor(() => {
      expect(screen.getByTestId("recent-sources-dropdown")).toBeInTheDocument();
    });

    // Click on the first item in the dropdown (find by the dropdown context)
    const dropdown = screen.getByTestId("recent-sources-dropdown");
    const recentItem = dropdown.querySelector("button");
    if (recentItem) {
      fireEvent.click(recentItem);
    }

    // Source folder should be populated
    await waitFor(() => {
      const button = screen.getByTestId("source-folder-button");
      expect(button.textContent).toContain("recent");
    });
  });

  it("should remove folder from history with X button", async () => {
    folderHistory.addSourceFolder("/path/to/remove");

    render(<FolderSelector onStart={mockOnStart} />);

    await waitFor(() => {
      expect(screen.getByTestId("recent-sources-toggle")).toBeInTheDocument();
    });

    // Open dropdown
    const dropdownToggle = screen.getByTestId("recent-sources-toggle");
    fireEvent.click(dropdownToggle);

    await waitFor(() => {
      expect(screen.getByTestId("recent-sources-dropdown")).toBeInTheDocument();
    });

    // Find and click the X button inside the dropdown
    const dropdown = screen.getByTestId("recent-sources-dropdown");
    const removeButton = dropdown.querySelector('button[class*="opacity-0"]');

    if (removeButton) {
      fireEvent.click(removeButton);

      await waitFor(() => {
        // After removal, the dropdown should close or the item should be gone
        expect(screen.queryByTestId("recent-sources-dropdown")).not.toBeInTheDocument();
      });
    }
  });

  it("should clear selected source folder", async () => {
    vi.mocked(tauri.selectFolder).mockResolvedValue("/path/to/source");

    render(<FolderSelector onStart={mockOnStart} />);

    // Select a folder
    const sourceButton = screen.getByLabelText(/select source folder/i);
    fireEvent.click(sourceButton);

    await waitFor(() => {
      expect(sourceButton.textContent).toContain("source");
    });

    // Find and click clear button
    const clearButton = screen.getByLabelText(/clear source folder/i);
    fireEvent.click(clearButton);

    await waitFor(() => {
      expect(sourceButton.textContent).toContain("Select folder with audio files");
    });
  });

  it("should clear selected destination folder", async () => {
    vi.mocked(tauri.selectFolder).mockResolvedValue("/path/to/dest");

    render(<FolderSelector onStart={mockOnStart} />);

    // Select source first (required)
    const sourceButton = screen.getByLabelText(/select source folder/i);
    fireEvent.click(sourceButton);

    await waitFor(() => {
      expect(sourceButton.textContent).toContain("dest");
    });

    // Now select destination
    const destButton = screen.getByLabelText(/destination folder/i);
    fireEvent.click(destButton);

    await waitFor(() => {
      expect(destButton.textContent).toContain("dest");
    });

    // Clear destination
    const clearButton = screen.getByLabelText(/clear destination folder/i);
    fireEvent.click(clearButton);

    await waitFor(() => {
      expect(destButton.textContent).not.toContain("/path/to/dest");
    });
  });

  it("should truncate long paths correctly", async () => {
    const longPath = "/very/long/path/to/music/library/with/many/nested/folders/source";
    vi.mocked(tauri.selectFolder).mockResolvedValue(longPath);

    render(<FolderSelector onStart={mockOnStart} />);

    const sourceButton = screen.getByLabelText(/select source folder/i);
    fireEvent.click(sourceButton);

    await waitFor(() => {
      const buttonText = sourceButton.textContent || "";
      // Should show truncated path with "..."
      expect(buttonText).toContain("...");
      expect(buttonText.length).toBeLessThan(longPath.length);
    });
  });

  it("should persist root folder setting between sessions", async () => {
    const rootPath = "/Users/test/Music";
    vi.mocked(tauri.selectFolder).mockResolvedValue(rootPath);

    const { unmount } = render(<FolderSelector onStart={mockOnStart} />);

    // Open root settings
    const settingsToggle = screen.getByText(/folder browser settings/i);
    fireEvent.click(settingsToggle);

    await waitFor(() => {
      expect(screen.getByText(/set root folder/i)).toBeInTheDocument();
    });

    // Set root folder
    const setRootButton = screen.getByText(/set root folder/i);
    fireEvent.click(setRootButton);

    await waitFor(() => {
      expect(screen.getByText(/Music/)).toBeInTheDocument();
    });

    // Unmount and remount
    unmount();

    render(<FolderSelector onStart={mockOnStart} />);

    // Open settings again
    const settingsToggle2 = screen.getByText(/folder browser settings/i);
    fireEvent.click(settingsToggle2);

    await waitFor(() => {
      // Root folder should be persisted
      expect(screen.getByText(/Music/)).toBeInTheDocument();
    });
  });

  it("should disable start button when no source selected", () => {
    render(<FolderSelector onStart={mockOnStart} />);

    const startButton = screen.getByText(/start session/i);
    expect(startButton).toBeDisabled();
  });

  it("should enable start button when source is selected", async () => {
    vi.mocked(tauri.selectFolder).mockResolvedValue("/path/to/source");

    render(<FolderSelector onStart={mockOnStart} />);

    const sourceButton = screen.getByLabelText(/select source folder/i);
    fireEvent.click(sourceButton);

    await waitFor(() => {
      const startButton = screen.getByText(/start session/i);
      expect(startButton).not.toBeDisabled();
    });
  });

  it("should toggle shuffle mode state", () => {
    render(<FolderSelector onStart={mockOnStart} />);

    const shuffleButton = screen.getByText(/off/i);
    expect(shuffleButton).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(shuffleButton);

    expect(shuffleButton).toHaveTextContent(/on/i);
    expect(shuffleButton).toHaveAttribute("aria-pressed", "true");
  });

  it("should handle folder selection error gracefully", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(tauri.selectFolder).mockRejectedValue(new Error("User cancelled"));

    render(<FolderSelector onStart={mockOnStart} />);

    const sourceButton = screen.getByLabelText(/select source folder/i);
    fireEvent.click(sourceButton);

    await waitFor(() => {
      expect(consoleError).toHaveBeenCalled();
    });

    consoleError.mockRestore();
  });

  it("should show recent destinations separately from sources", async () => {
    folderHistory.addSourceFolder("/path/to/source");
    folderHistory.addDestinationFolder("/path/to/dest");

    render(<FolderSelector onStart={mockOnStart} />);

    await waitFor(() => {
      // Should have both source and destination dropdowns
      const dropdowns = screen.getAllByText(/recent/i);
      expect(dropdowns.length).toBeGreaterThanOrEqual(2);
    });
  });
});
