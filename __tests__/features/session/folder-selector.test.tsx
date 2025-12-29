import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FolderSelector } from "@/features/session/components/folder-selector";
import type { SessionMode } from "@/features/session/machines/appMachine";

// Mock Tauri
const mockSelectFolder = vi.fn();
vi.mock("@/lib/tauri", () => ({
  selectFolder: (...args: unknown[]) => mockSelectFolder(...args),
}));

// Mock folder-history to avoid localStorage issues
vi.mock("@/lib/folder-history", () => ({
  getLastSource: vi.fn(() => ""),
  getLastDestination: vi.fn(() => ""),
  getRootFolder: vi.fn(() => ""),
  getAllRecentFolders: vi.fn(() => []),
  addSourceFolder: vi.fn(),
  addDestinationFolder: vi.fn(),
  setRootFolder: vi.fn(),
  removeFolder: vi.fn(),
}));

// Mock framer-motion
vi.mock("framer-motion", async () => {
  const React = await import("react");

  const MockMotionDiv = React.forwardRef(
    (
      { children, ...props }: React.PropsWithChildren<Record<string, unknown>>,
      ref: React.Ref<HTMLDivElement>
    ) => (
      <div ref={ref} {...props}>
        {children}
      </div>
    )
  );
  MockMotionDiv.displayName = "MockMotionDiv";

  const MockAnimatePresence = ({ children }: { children: React.ReactNode }) => <>{children}</>;
  MockAnimatePresence.displayName = "MockAnimatePresence";

  return {
    motion: {
      div: MockMotionDiv,
    },
    AnimatePresence: MockAnimatePresence,
  };
});

describe("FolderSelector", () => {
  const mockOnStart = vi.fn();
  const mockOnSessionModeChange = vi.fn();

  const defaultProps = {
    onStart: mockOnStart,
    sessionMode: "dig" as SessionMode,
    onSessionModeChange: mockOnSessionModeChange,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockSelectFolder.mockResolvedValue(null);
  });

  describe("Initial Render", () => {
    it("renders the start session button disabled initially", () => {
      render(<FolderSelector {...defaultProps} />);

      const startButton = screen.getByTestId("start-session-button");
      expect(startButton).toBeDisabled();
    });

    it("renders source folder input", () => {
      render(<FolderSelector {...defaultProps} />);

      expect(screen.getByTestId("source-folder-button")).toBeInTheDocument();
    });

    it("renders destination folder input in dig mode", () => {
      render(<FolderSelector {...defaultProps} sessionMode="dig" />);

      expect(screen.getByTestId("destination-folder-button")).toBeInTheDocument();
    });

    it("hides destination folder input in curate mode", () => {
      render(<FolderSelector {...defaultProps} sessionMode="curate" />);

      expect(screen.queryByTestId("destination-folder-button")).not.toBeInTheDocument();
    });

    it("renders shuffle toggle", () => {
      render(<FolderSelector {...defaultProps} />);

      expect(screen.getByTestId("shuffle-toggle")).toBeInTheDocument();
    });
  });

  describe("Mode Selection", () => {
    it("shows dig mode as selected when sessionMode is dig", () => {
      render(<FolderSelector {...defaultProps} sessionMode="dig" />);

      expect(screen.getByTestId("mode-dig")).toBeInTheDocument();
    });

    it("shows curate mode as selected when sessionMode is curate", () => {
      render(<FolderSelector {...defaultProps} sessionMode="curate" />);

      expect(screen.getByTestId("mode-curate")).toBeInTheDocument();
    });

    it("calls onSessionModeChange when mode is changed", async () => {
      const user = userEvent.setup();
      render(<FolderSelector {...defaultProps} sessionMode="dig" />);

      await user.click(screen.getByTestId("mode-curate"));

      expect(mockOnSessionModeChange).toHaveBeenCalledWith("curate");
    });

    it("destination folder appears/disappears based on mode", async () => {
      const { rerender } = render(<FolderSelector {...defaultProps} sessionMode="dig" />);

      expect(screen.getByTestId("destination-folder-button")).toBeInTheDocument();

      rerender(<FolderSelector {...defaultProps} sessionMode="curate" />);

      expect(screen.queryByTestId("destination-folder-button")).not.toBeInTheDocument();
    });
  });

  describe("Source Folder Selection", () => {
    it("opens folder dialog when source folder button is clicked", async () => {
      const user = userEvent.setup();
      mockSelectFolder.mockResolvedValue("/test/source/folder");

      render(<FolderSelector {...defaultProps} />);

      await user.click(screen.getByTestId("source-folder-button"));

      expect(mockSelectFolder).toHaveBeenCalled();
      expect(mockSelectFolder.mock.calls[0][0]).toBe("Select source folder (contains audio files)");
    });

    it("enables start button after source folder is selected", async () => {
      const user = userEvent.setup();
      mockSelectFolder.mockResolvedValue("/test/source/folder");

      render(<FolderSelector {...defaultProps} />);

      await user.click(screen.getByTestId("source-folder-button"));

      await waitFor(() => {
        expect(screen.getByTestId("start-session-button")).toBeEnabled();
      });
    });

    it("displays selected source folder path", async () => {
      const user = userEvent.setup();
      mockSelectFolder.mockResolvedValue("/test/source/folder");

      render(<FolderSelector {...defaultProps} />);

      await user.click(screen.getByTestId("source-folder-button"));

      await waitFor(() => {
        expect(screen.getByTestId("source-folder-button")).toHaveTextContent("/test/source/folder");
      });
    });
  });

  describe("Destination Folder Selection", () => {
    it("opens folder dialog when destination folder button is clicked", async () => {
      const user = userEvent.setup();
      mockSelectFolder.mockResolvedValue("/test/dest/folder");

      render(<FolderSelector {...defaultProps} sessionMode="dig" />);

      await user.click(screen.getByTestId("destination-folder-button"));

      expect(mockSelectFolder).toHaveBeenCalled();
      expect(mockSelectFolder.mock.calls[0][0]).toBe(
        "Select destination folder (for liked tracks)"
      );
    });

    it("destination folder is optional - start button enabled without it", async () => {
      const user = userEvent.setup();
      mockSelectFolder.mockResolvedValue("/test/source/folder");

      render(<FolderSelector {...defaultProps} sessionMode="dig" />);

      // Only select source folder
      await user.click(screen.getByTestId("source-folder-button"));

      await waitFor(() => {
        expect(screen.getByTestId("start-session-button")).toBeEnabled();
      });
    });
  });

  describe("Shuffle Toggle", () => {
    it("toggle starts in OFF state", () => {
      render(<FolderSelector {...defaultProps} />);

      expect(screen.getByTestId("shuffle-toggle")).toHaveTextContent("OFF");
    });

    it("toggle switches to ON when clicked", async () => {
      const user = userEvent.setup();
      render(<FolderSelector {...defaultProps} />);

      await user.click(screen.getByTestId("shuffle-toggle"));

      expect(screen.getByTestId("shuffle-toggle")).toHaveTextContent("ON");
    });

    it("toggle switches back to OFF when clicked again", async () => {
      const user = userEvent.setup();
      render(<FolderSelector {...defaultProps} />);

      await user.click(screen.getByTestId("shuffle-toggle"));
      await user.click(screen.getByTestId("shuffle-toggle"));

      expect(screen.getByTestId("shuffle-toggle")).toHaveTextContent("OFF");
    });
  });

  describe("Start Session", () => {
    it("calls onStart with correct parameters", async () => {
      const user = userEvent.setup();
      mockSelectFolder.mockResolvedValueOnce("/test/source").mockResolvedValueOnce("/test/dest");

      render(<FolderSelector {...defaultProps} sessionMode="dig" />);

      // Select source
      await user.click(screen.getByTestId("source-folder-button"));
      await waitFor(() => {
        expect(screen.getByTestId("start-session-button")).toBeEnabled();
      });

      // Select destination
      await user.click(screen.getByTestId("destination-folder-button"));

      // Enable shuffle
      await user.click(screen.getByTestId("shuffle-toggle"));

      // Start session
      await user.click(screen.getByTestId("start-session-button"));

      expect(mockOnStart).toHaveBeenCalledWith("/test/source", "/test/dest", true, "dig");
    });

    it("start button remains disabled without source folder", () => {
      render(<FolderSelector {...defaultProps} />);

      expect(screen.getByTestId("start-session-button")).toBeDisabled();
    });

    it("passes empty string for destination when not set", async () => {
      const user = userEvent.setup();
      mockSelectFolder.mockResolvedValue("/test/source");

      render(<FolderSelector {...defaultProps} sessionMode="dig" />);

      await user.click(screen.getByTestId("source-folder-button"));
      await waitFor(() => {
        expect(screen.getByTestId("start-session-button")).toBeEnabled();
      });

      await user.click(screen.getByTestId("start-session-button"));

      expect(mockOnStart).toHaveBeenCalledWith("/test/source", "", false, "dig");
    });
  });

  describe("Clear Buttons", () => {
    it("clears source folder when clear button is clicked", async () => {
      const user = userEvent.setup();
      mockSelectFolder.mockResolvedValue("/test/source");

      render(<FolderSelector {...defaultProps} />);

      // Select source
      await user.click(screen.getByTestId("source-folder-button"));
      await waitFor(() => {
        expect(screen.getByTestId("start-session-button")).toBeEnabled();
      });

      // Clear source
      await user.click(screen.getByTestId("clear-source-folder-button"));

      await waitFor(() => {
        expect(screen.getByTestId("start-session-button")).toBeDisabled();
      });
    });
  });

  describe("Root Folder Settings", () => {
    it("renders root folder settings toggle", () => {
      render(<FolderSelector {...defaultProps} />);

      expect(screen.getByTestId("root-folder-settings-toggle")).toBeInTheDocument();
    });
  });
});
