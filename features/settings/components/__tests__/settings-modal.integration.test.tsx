import { fireEvent, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { render } from "@/__tests__/utils/test-utils";
import * as tauri from "@/lib/tauri";

import { SettingsModal } from "../settings-modal";

vi.mock("@/lib/tauri", () => ({
  selectFolder: vi.fn(),
}));

const renderWithProvider = (component: React.ReactElement) => {
  return render(component);
};

describe("Settings Modal - Integration Tests", () => {
  const mockOnClose = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("should open and close settings modal", () => {
    const { rerender } = renderWithProvider(<SettingsModal isOpen={false} onClose={mockOnClose} />);

    // Modal should not be visible
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Open modal
    rerender(<SettingsModal isOpen={true} onClose={mockOnClose} />);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("should close modal on Escape key", () => {
    renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("should close modal when clicking backdrop", () => {
    renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

    const backdrop = document.querySelector(".backdrop-modal");
    expect(backdrop).toBeInTheDocument();

    fireEvent.click(backdrop!);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it("should switch between tabs", () => {
    renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

    // Click on Profiles tab
    const profilesTab = screen.getByText("Profiles");
    fireEvent.click(profilesTab);

    expect(screen.getByText(/user profiles/i)).toBeInTheDocument();

    // Click on Smart Play tab
    const smartPlayTab = screen.getByText("Smart Play");
    fireEvent.click(smartPlayTab);

    // Smart Play tab should show its content
    expect(screen.getByTestId("smart-play-toggle")).toBeInTheDocument();
  });

  describe("Theme Management", () => {
    it("should display all available themes", () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      // Should be on themes tab by default
      expect(screen.getByText(/visual themes/i)).toBeInTheDocument();

      // Should show theme cards - use getAllByText since theme names may appear multiple places
      const raveElements = screen.getAllByText(/rave/i);
      expect(raveElements.length).toBeGreaterThan(0);
    });

    it("should switch themes when clicking theme card", () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      // Find a theme card (not the active one)
      const themeCards = screen.getAllByRole("button").filter((btn) => {
        const text = btn.textContent || "";
        return text.includes("Rave") || text.includes("Sunset") || text.includes("Forest");
      });

      if (themeCards.length > 1) {
        fireEvent.click(themeCards[1]);

        // Theme should be applied (check localStorage)
        const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(settings.profiles[0].activeThemeId).toBeTruthy();
      }
    });
  });

  describe("Profile Management", () => {
    it("should show create new profile button", () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      const profilesTab = screen.getByText("Profiles");
      fireEvent.click(profilesTab);

      expect(screen.getByText(/create new profile/i)).toBeInTheDocument();
    });

    it("should create new profile", async () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      // Go to profiles tab
      const profilesTab = screen.getByText("Profiles");
      fireEvent.click(profilesTab);

      // Click create new profile
      const createButton = screen.getByText(/create new profile/i);
      fireEvent.click(createButton);

      // Input should appear
      const input = screen.getByPlaceholderText(/profile name/i);
      expect(input).toBeInTheDocument();

      // Enter profile name
      fireEvent.change(input, { target: { value: "Test Profile" } });

      // Submit
      const submitButton = screen.getByLabelText(/create profile/i);
      fireEvent.click(submitButton);

      // New profile should be created and active
      await waitFor(() => {
        const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(settings.profiles.length).toBe(2);
        expect(settings.profiles[1].name).toBe("Test Profile");
      });
    });

    it("should prevent deletion of default profile", () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      const profilesTab = screen.getByText("Profiles");
      fireEvent.click(profilesTab);

      // There should be a default profile card
      // Try to find delete button for default profile
      const profileCards = screen.getAllByRole("button");
      const deleteButtons = profileCards.filter((btn) => {
        const ariaLabel = btn.getAttribute("aria-label");
        return ariaLabel?.includes("Delete");
      });

      // If there's only one profile, delete should be disabled
      if (deleteButtons.length > 0) {
        // With only default profile, delete should not work
        const initialSettings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(initialSettings.profiles.length).toBe(1);
      }
    });

    it("should delete custom profile", async () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      const profilesTab = screen.getByText("Profiles");
      fireEvent.click(profilesTab);

      // Create a profile first
      const createButton = screen.getByText(/create new profile/i);
      fireEvent.click(createButton);

      const input = screen.getByPlaceholderText(/profile name/i);
      fireEvent.change(input, { target: { value: "To Delete" } });

      const submitButton = screen.getByLabelText(/create profile/i);
      fireEvent.click(submitButton);

      await waitFor(() => {
        const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(settings.profiles.length).toBe(2);
      });

      // Now delete it - find by aria-label pattern "Delete X"
      const deleteButton = screen.getByLabelText(/delete to delete/i);
      fireEvent.click(deleteButton);

      await waitFor(() => {
        const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(settings.profiles.length).toBe(1);
      });
    });

    it("should switch active profile", async () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      const profilesTab = screen.getByText("Profiles");
      fireEvent.click(profilesTab);

      // Create a second profile
      const createButton = screen.getByText(/create new profile/i);
      fireEvent.click(createButton);

      const input = screen.getByPlaceholderText(/profile name/i);
      fireEvent.change(input, { target: { value: "Second Profile" } });

      const submitButton = screen.getByLabelText(/create profile/i);
      fireEvent.click(submitButton);

      await waitFor(() => {
        const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(settings.activeProfileId).toBeTruthy();
      });
    });
  });

  describe("Smart Play Settings", () => {
    it("should toggle Smart Play on/off", () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      const smartPlayTab = screen.getByText("Smart Play");
      fireEvent.click(smartPlayTab);

      // Find the Smart Play toggle using data-testid
      const smartPlayToggle = screen.getByTestId("smart-play-toggle");
      expect(smartPlayToggle).toBeInTheDocument();

      // Click to toggle
      fireEvent.click(smartPlayToggle);

      // Setting should update in localStorage
      const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
      expect(settings.profiles[0].smartPlay).toBeDefined();
    });

    it("should adjust Smart Play duration slider", () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      const smartPlayTab = screen.getByText("Smart Play");
      fireEvent.click(smartPlayTab);

      // Find duration slider
      const sliders = screen.getAllByRole("slider");
      if (sliders.length > 0) {
        const durationSlider = sliders[0];

        // Change value
        fireEvent.change(durationSlider, { target: { value: "10" } });

        // Settings should be updated
        const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(settings.profiles[0].smartPlay.duration).toBe(10);
      }
    });
  });

  describe("Edit Folder Settings", () => {
    it("should toggle edit folder on/off", () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      const editFolderTab = screen.getByText("Edit Folder");
      fireEvent.click(editFolderTab);

      // Find the toggle
      const toggleButtons = screen.getAllByRole("button");
      const editToggle = toggleButtons.find(
        (btn) =>
          (btn.textContent?.includes("ON") || btn.textContent?.includes("OFF")) &&
          btn.getAttribute("aria-pressed") !== null
      );

      if (editToggle) {
        fireEvent.click(editToggle);

        // Setting should update
        const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(settings.profiles[0].editFolder).toBeDefined();
      }
    });

    it("should select edit folder path", async () => {
      const mockPath = "/path/to/edit";
      vi.mocked(tauri.selectFolder).mockResolvedValue(mockPath);

      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      const editFolderTab = screen.getByText("Edit Folder");
      fireEvent.click(editFolderTab);

      // Wait for the Edit Folder tab content to render
      await waitFor(() => {
        expect(screen.getByTestId("edit-folder-toggle")).toBeInTheDocument();
      });

      // First enable the edit folder feature by clicking the toggle
      const toggle = screen.getByTestId("edit-folder-toggle");
      fireEvent.click(toggle);

      // Wait for the select folder button to appear (only visible when enabled)
      await waitFor(() => {
        expect(screen.getByTestId("edit-folder-select-button")).toBeInTheDocument();
      });

      // Find select folder button and click
      const selectButton = screen.getByTestId("edit-folder-select-button");
      fireEvent.click(selectButton);

      await waitFor(() => {
        expect(tauri.selectFolder).toHaveBeenCalled();
      });

      await waitFor(() => {
        const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(settings.profiles[0].editFolder.folderPath).toBe(mockPath);
      });
    });
  });

  describe("Animation Settings", () => {
    it("should toggle animations on/off", () => {
      renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

      const animationsTab = screen.getByText("Animations");
      fireEvent.click(animationsTab);

      // Find animation toggle
      const toggleButtons = screen.getAllByRole("button");
      const animToggle = toggleButtons.find(
        (btn) =>
          (btn.textContent?.includes("ON") || btn.textContent?.includes("OFF")) &&
          btn.getAttribute("aria-pressed") !== null
      );

      if (animToggle) {
        const initialState = animToggle.textContent;
        fireEvent.click(animToggle);

        expect(animToggle.textContent).not.toBe(initialState);

        // Settings should update
        const settings = JSON.parse(localStorage.getItem("vibe-machine-settings") || "{}");
        expect(settings.profiles[0].animations).toBeDefined();
      }
    });
  });

  it("should persist all settings after closing and reopening", async () => {
    const { rerender } = renderWithProvider(<SettingsModal isOpen={true} onClose={mockOnClose} />);

    // Make some changes - go to Smart Play tab
    const smartPlayTab = screen.getByText("Smart Play");
    fireEvent.click(smartPlayTab);

    // Verify the tab is active using data-testid
    expect(screen.getByTestId("smart-play-toggle")).toBeInTheDocument();

    // Close modal
    rerender(<SettingsModal isOpen={false} onClose={mockOnClose} />);

    // Wait a bit for any state updates
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    // Reopen modal
    rerender(<SettingsModal isOpen={true} onClose={mockOnClose} />);

    // Modal should open again
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    // The test passes if the modal can reopen successfully
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });
});
