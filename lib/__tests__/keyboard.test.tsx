import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Decision } from "@/features/player/types";

import { useKeyboardShortcuts } from "../keyboard";

describe("Keyboard Shortcuts", () => {
  let onDecision: ReturnType<typeof vi.fn<[Decision], void>>;
  let onReplay: ReturnType<typeof vi.fn>;
  let onSmartPlayNext: ReturnType<typeof vi.fn>;
  let onSmartPlayPrev: ReturnType<typeof vi.fn>;
  let mockAudioElement: {
    paused: boolean;
    currentTime: number;
    duration: number;
    play: ReturnType<typeof vi.fn>;
    pause: ReturnType<typeof vi.fn>;
  };
  let audioRef: React.RefObject<HTMLAudioElement>;

  beforeEach(() => {
    onDecision = vi.fn();
    onReplay = vi.fn();
    onSmartPlayNext = vi.fn();
    onSmartPlayPrev = vi.fn();

    mockAudioElement = {
      paused: false,
      currentTime: 30,
      duration: 300,
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
    };

    audioRef = {
      current: mockAudioElement as unknown as HTMLAudioElement,
    };
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const fireKeydown = (key: string) => {
    const event = new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(event);
    return event;
  };

  describe("Decision Keys", () => {
    beforeEach(() => {
      renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          true
        )
      );
    });

    it("should trigger like decision on 'a' key", () => {
      fireKeydown("a");
      expect(onDecision).toHaveBeenCalledWith("like");
    });

    it("should trigger skip decision on 's' key", () => {
      fireKeydown("s");
      expect(onDecision).toHaveBeenCalledWith("skip");
    });

    it("should trigger dislike decision on 'd' key", () => {
      fireKeydown("d");
      expect(onDecision).toHaveBeenCalledWith("dislike");
    });

    it("should trigger quit decision on 'q' key", () => {
      fireKeydown("q");
      expect(onDecision).toHaveBeenCalledWith("quit");
    });

    it("should trigger edit decision on 'e' key when edit folder is enabled", () => {
      fireKeydown("e");
      expect(onDecision).toHaveBeenCalledWith("edit");
    });

    it("should be case insensitive", () => {
      fireKeydown("A");
      fireKeydown("S");
      fireKeydown("D");
      fireKeydown("Q");
      expect(onDecision).toHaveBeenCalledTimes(4);
    });
  });

  describe("Edit Key - hasEditFolder Guard", () => {
    it("should NOT trigger edit when hasEditFolder is false", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          false
        )
      );

      fireKeydown("e");
      expect(onDecision).not.toHaveBeenCalled();
    });

    it("should trigger edit when hasEditFolder is true", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          true
        )
      );

      fireKeydown("e");
      expect(onDecision).toHaveBeenCalledWith("edit");
    });
  });

  describe("Space Bar - Pause/Resume", () => {
    beforeEach(() => {
      renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          false
        )
      );
    });

    it("should pause audio when playing", () => {
      mockAudioElement.paused = false;
      fireKeydown(" ");
      expect(mockAudioElement.pause).toHaveBeenCalled();
    });

    it("should resume audio when paused", () => {
      mockAudioElement.paused = true;
      fireKeydown(" ");
      expect(mockAudioElement.play).toHaveBeenCalled();
    });
  });

  describe("Smart Play - Arrow Navigation", () => {
    beforeEach(() => {
      renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          true,
          onSmartPlayNext,
          onSmartPlayPrev,
          false
        )
      );
    });

    it("should navigate to next section on ArrowRight when Smart Play is active", () => {
      fireKeydown("ArrowRight");
      expect(onSmartPlayNext).toHaveBeenCalled();
    });

    it("should navigate to previous section on ArrowLeft when Smart Play is active", () => {
      fireKeydown("ArrowLeft");
      expect(onSmartPlayPrev).toHaveBeenCalled();
    });

    it("should trigger replay on 'r' key when Smart Play is active", () => {
      fireKeydown("r");
      expect(onReplay).toHaveBeenCalled();
    });
  });

  describe("Smart Play - Replay Guard", () => {
    it("should NOT trigger replay when Smart Play is inactive", () => {
      renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          false
        )
      );

      fireKeydown("r");
      expect(onReplay).not.toHaveBeenCalled();
    });
  });

  describe("Normal Mode - Arrow Seeking", () => {
    beforeEach(() => {
      renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          false
        )
      );
    });

    it("should seek backward 5 seconds on ArrowLeft in normal mode", () => {
      mockAudioElement.currentTime = 30;
      fireKeydown("ArrowLeft");
      expect(mockAudioElement.currentTime).toBe(25);
    });

    it("should seek forward 5 seconds on ArrowRight in normal mode", () => {
      mockAudioElement.currentTime = 30;
      fireKeydown("ArrowRight");
      expect(mockAudioElement.currentTime).toBe(35);
    });

    it("should not seek before 0 seconds", () => {
      mockAudioElement.currentTime = 3;
      fireKeydown("ArrowLeft");
      expect(mockAudioElement.currentTime).toBe(0);
    });

    it("should not seek past duration", () => {
      mockAudioElement.currentTime = 297;
      mockAudioElement.duration = 300;
      fireKeydown("ArrowRight");
      expect(mockAudioElement.currentTime).toBe(297);
    });
  });

  describe("Input Field Exclusion", () => {
    beforeEach(() => {
      renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          true
        )
      );
    });

    it("should ignore keydown in input fields", () => {
      const input = document.createElement("input");
      document.body.appendChild(input);

      const event = new KeyboardEvent("keydown", {
        key: "a",
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(event, "target", {
        value: input,
        enumerable: true,
      });

      window.dispatchEvent(event);
      expect(onDecision).not.toHaveBeenCalled();

      document.body.removeChild(input);
    });

    it("should ignore keydown in textarea fields", () => {
      const textarea = document.createElement("textarea");
      document.body.appendChild(textarea);

      const event = new KeyboardEvent("keydown", {
        key: "a",
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(event, "target", {
        value: textarea,
        enumerable: true,
      });

      window.dispatchEvent(event);
      expect(onDecision).not.toHaveBeenCalled();

      document.body.removeChild(textarea);
    });

    it("should ignore keydown in contentEditable elements", () => {
      const div = document.createElement("div");
      div.contentEditable = "true";
      document.body.appendChild(div);

      // Need to actually set isContentEditable property
      Object.defineProperty(div, "isContentEditable", {
        value: true,
        writable: true,
      });

      const event = new KeyboardEvent("keydown", {
        key: "a",
        bubbles: true,
        cancelable: true,
      });

      Object.defineProperty(event, "target", {
        value: div,
        enumerable: true,
      });

      window.dispatchEvent(event);
      expect(onDecision).not.toHaveBeenCalled();

      document.body.removeChild(div);
    });
  });

  describe("Event Handling", () => {
    beforeEach(() => {
      renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          false
        )
      );
    });

    it("should use capture phase for event listening", () => {
      const addEventListenerSpy = vi.spyOn(window, "addEventListener");

      const { unmount } = renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          false
        )
      );

      expect(addEventListenerSpy).toHaveBeenCalledWith("keydown", expect.any(Function), true);

      unmount();
      addEventListenerSpy.mockRestore();
    });

    it("should cleanup event listener on unmount", () => {
      const removeEventListenerSpy = vi.spyOn(window, "removeEventListener");

      const { unmount } = renderHook(() =>
        useKeyboardShortcuts(
          onDecision,
          onReplay,
          true,
          audioRef,
          false,
          undefined,
          undefined,
          false
        )
      );

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith("keydown", expect.any(Function), true);

      removeEventListenerSpy.mockRestore();
    });
  });
});
