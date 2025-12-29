import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useKeyboardShortcuts } from "@/lib/keyboard";

// Mock feature flags
vi.mock("@/lib/feature-flags", () => ({
  isFeatureEnabled: vi.fn((flag: string) => flag === "editFolder"),
}));

describe("useKeyboardShortcuts", () => {
  const mockOnDecision = vi.fn();
  const mockOnReplay = vi.fn();
  const mockOnSmartPlayNext = vi.fn();
  const mockOnSmartPlayPrev = vi.fn();
  const mockOnRemoveArtwork = vi.fn();

  const createMockAudioRef = (overrides = {}) => ({
    current: {
      paused: true,
      currentTime: 30,
      duration: 180,
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      ...overrides,
    } as unknown as HTMLAudioElement,
  });

  const defaultProps = {
    onDecision: mockOnDecision,
    onReplay: mockOnReplay,
    hasDestination: true,
    audioRef: createMockAudioRef(),
    smartPlayActive: false,
    onSmartPlayNext: mockOnSmartPlayNext,
    onSmartPlayPrev: mockOnSmartPlayPrev,
    hasEditFolder: false,
    onRemoveArtwork: mockOnRemoveArtwork,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    // Clean up any event listeners
  });

  const fireKeydown = (key: string, options: Partial<KeyboardEventInit> = {}) => {
    const event = new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
      ...options,
    });
    window.dispatchEvent(event);
    return event;
  };

  describe("Decision Keys", () => {
    it("A key triggers like decision", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("a");

      expect(mockOnDecision).toHaveBeenCalledWith("like");
    });

    it("D key triggers dislike decision", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("d");

      expect(mockOnDecision).toHaveBeenCalledWith("dislike");
    });

    it("S key triggers skip decision", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("s");

      expect(mockOnDecision).toHaveBeenCalledWith("skip");
    });

    it("Q key triggers quit decision", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("q");

      expect(mockOnDecision).toHaveBeenCalledWith("quit");
    });

    it("E key triggers edit decision when hasEditFolder is true", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          true, // hasEditFolder
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("e");

      expect(mockOnDecision).toHaveBeenCalledWith("edit");
    });

    it("E key does nothing when hasEditFolder is false", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          false, // hasEditFolder
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("e");

      expect(mockOnDecision).not.toHaveBeenCalled();
    });
  });

  describe("Playback Keys", () => {
    it("Space toggles play/pause - plays when paused", () => {
      const audioRef = createMockAudioRef({ paused: true });

      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown(" ");

      expect(audioRef.current?.play).toHaveBeenCalled();
    });

    it("Space toggles play/pause - pauses when playing", () => {
      const audioRef = createMockAudioRef({ paused: false });

      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown(" ");

      expect(audioRef.current?.pause).toHaveBeenCalled();
    });

    it("ArrowLeft seeks backward 5 seconds in normal mode", () => {
      const audioRef = createMockAudioRef({ currentTime: 30 });

      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          audioRef,
          false, // smartPlayActive = false
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("ArrowLeft");

      expect(audioRef.current?.currentTime).toBe(25);
    });

    it("ArrowRight seeks forward 5 seconds in normal mode", () => {
      const audioRef = createMockAudioRef({ currentTime: 30, duration: 180 });

      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          audioRef,
          false, // smartPlayActive = false
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("ArrowRight");

      expect(audioRef.current?.currentTime).toBe(35);
    });

    it("ArrowLeft does not go below 0 seconds", () => {
      const audioRef = createMockAudioRef({ currentTime: 2 });

      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          audioRef,
          false,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("ArrowLeft");

      expect(audioRef.current?.currentTime).toBe(0);
    });

    it("ArrowRight does not seek past duration", () => {
      const audioRef = createMockAudioRef({ currentTime: 178, duration: 180 });

      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          audioRef,
          false,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("ArrowRight");

      // Should not change because 178 + 5 = 183 > 180
      expect(audioRef.current?.currentTime).toBe(178);
    });
  });

  describe("Smart Play Keys", () => {
    it("ArrowLeft calls onSmartPlayPrev when Smart Play is active", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          true, // smartPlayActive
          mockOnSmartPlayNext,
          mockOnSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("ArrowLeft");

      expect(mockOnSmartPlayPrev).toHaveBeenCalled();
    });

    it("ArrowRight calls onSmartPlayNext when Smart Play is active", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          true, // smartPlayActive
          mockOnSmartPlayNext,
          mockOnSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("ArrowRight");

      expect(mockOnSmartPlayNext).toHaveBeenCalled();
    });

    it("R key calls onReplay when Smart Play is active", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          true, // smartPlayActive
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("r");

      expect(mockOnReplay).toHaveBeenCalled();
    });

    it("R key does nothing when Smart Play is not active", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          false, // smartPlayActive
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("r");

      expect(mockOnReplay).not.toHaveBeenCalled();
    });
  });

  describe("Remove Artwork", () => {
    it("X key calls onRemoveArtwork when provided", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          mockOnRemoveArtwork
        )
      );

      fireKeydown("x");

      expect(mockOnRemoveArtwork).toHaveBeenCalled();
    });
  });

  describe("Input Focus Handling", () => {
    it("ignores keys when input element is focused", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      // Create an input element and add it to document
      const input = document.createElement("input");
      document.body.appendChild(input);
      input.focus();

      // Dispatch keydown on the input
      const event = new KeyboardEvent("keydown", {
        key: "a",
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, "target", { value: input, writable: false });
      input.dispatchEvent(event);

      expect(mockOnDecision).not.toHaveBeenCalled();

      // Cleanup
      document.body.removeChild(input);
    });

    it("ignores keys when textarea element is focused", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      const textarea = document.createElement("textarea");
      document.body.appendChild(textarea);
      textarea.focus();

      const event = new KeyboardEvent("keydown", {
        key: "a",
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, "target", { value: textarea, writable: false });
      textarea.dispatchEvent(event);

      expect(mockOnDecision).not.toHaveBeenCalled();

      document.body.removeChild(textarea);
    });
  });

  describe("Case Insensitivity", () => {
    it("handles uppercase keys", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      fireKeydown("A");

      expect(mockOnDecision).toHaveBeenCalledWith("like");
    });
  });

  describe("Cleanup", () => {
    it("removes event listener on unmount", () => {
      const removeEventListenerSpy = vi.spyOn(window, "removeEventListener");

      const { unmount } = renderHook(() =>
        useKeyboardShortcuts(
          defaultProps.onDecision,
          defaultProps.onReplay,
          defaultProps.hasDestination,
          defaultProps.audioRef,
          defaultProps.smartPlayActive,
          defaultProps.onSmartPlayNext,
          defaultProps.onSmartPlayPrev,
          defaultProps.hasEditFolder,
          defaultProps.onRemoveArtwork
        )
      );

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith("keydown", expect.any(Function), true);

      removeEventListenerSpy.mockRestore();
    });
  });
});
