import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createActor } from "xstate";

import { BUILT_IN_PRESETS } from "@/features/player/types";

import { playerMachine } from "../playerMachine";

describe("Player Machine", () => {
  let actor: ReturnType<typeof createActor<typeof playerMachine>>;

  beforeEach(() => {
    actor = createActor(playerMachine, {
      input: { tracks: ["/test/track1.mp3", "/test/track2.mp3", "/test/track3.mp3"] },
    });
    actor.start();
  });

  afterEach(() => {
    actor.stop();
  });

  describe("Initial State", () => {
    it("should start in idle state", () => {
      expect(actor.getSnapshot().matches("idle")).toBe(true);
    });

    it("should have Smart Play enabled by default", () => {
      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.settings.enabled).toBe(true);
    });

    it("should have standard preset as default", () => {
      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.settings.activePresetId).toBe("standard");
      expect(snapshot.context.smartPlay.activePreset.id).toBe("standard");
    });
  });

  describe("Smart Play - State Transitions", () => {
    it("should enter smartPlayActive when Smart Play is enabled", () => {
      const metadata = {
        filepath: "/test.mp3",
        duration: 300,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };

      actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });

      const snapshot = actor.getSnapshot();
      expect(snapshot.matches({ reviewing: "smartPlayActive" })).toBe(true);
    });

    it("should initialize Smart Play at first section", () => {
      const metadata = {
        filepath: "/test.mp3",
        duration: 300,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };

      actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.currentSectionIndex).toBe(0);
      expect(snapshot.context.smartPlay.sectionStartTime).toBe(BUILT_IN_PRESETS[0].timestamps[0]);
    });
  });

  describe("Smart Play - Section Navigation", () => {
    beforeEach(() => {
      const metadata = {
        filepath: "/test.mp3",
        duration: 300,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };
      actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
      // Complete seeking to get into playingSection state
      actor.send({ type: "SEEK_COMPLETE" });
    });

    it("should increment section on SMART_PLAY_NEXT", () => {
      actor.send({ type: "SMART_PLAY_NEXT" });
      // Complete the seeking after navigation
      actor.send({ type: "SEEK_COMPLETE" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.currentSectionIndex).toBe(1);
    });

    it("should decrement section on SMART_PLAY_PREV", () => {
      // Move to section 1 first
      actor.send({ type: "SMART_PLAY_NEXT" });
      actor.send({ type: "SEEK_COMPLETE" });
      // Then go back
      actor.send({ type: "SMART_PLAY_PREV" });
      actor.send({ type: "SEEK_COMPLETE" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.currentSectionIndex).toBe(0);
    });

    it("should not go below section 0 with SMART_PLAY_PREV", () => {
      actor.send({ type: "SMART_PLAY_PREV" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.currentSectionIndex).toBe(0);
    });

    it("should update sectionStartTime when navigating", () => {
      const preset = actor.getSnapshot().context.smartPlay.activePreset;
      actor.send({ type: "SMART_PLAY_NEXT" });
      actor.send({ type: "SEEK_COMPLETE" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.sectionStartTime).toBe(preset.timestamps[1]);
    });

    it("should reset to first section on SMART_PLAY_REPLAY", () => {
      // Navigate forward
      actor.send({ type: "SMART_PLAY_NEXT" });
      actor.send({ type: "SEEK_COMPLETE" });
      actor.send({ type: "SMART_PLAY_NEXT" });
      actor.send({ type: "SEEK_COMPLETE" });

      // Replay
      actor.send({ type: "SMART_PLAY_REPLAY" });
      actor.send({ type: "SEEK_COMPLETE" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.currentSectionIndex).toBe(0);
      expect(snapshot.context.smartPlay.sectionStartTime).toBe(
        snapshot.context.smartPlay.activePreset.timestamps[0]
      );
    });
  });

  describe("Smart Play - Section Completion", () => {
    beforeEach(() => {
      const metadata = {
        filepath: "/test.mp3",
        duration: 300,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };
      actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
      actor.send({ type: "SEEK_COMPLETE" });
    });

    it("should auto-advance on SECTION_COMPLETE when more sections exist", () => {
      actor.send({ type: "SECTION_COMPLETE" });
      actor.send({ type: "SEEK_COMPLETE" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.currentSectionIndex).toBe(1);
    });

    it("should transition to allSectionsComplete when all sections done", () => {
      const preset = actor.getSnapshot().context.smartPlay.activePreset;
      const totalSections = preset.timestamps.length;

      // Complete all sections
      for (let i = 0; i < totalSections; i++) {
        actor.send({ type: "SECTION_COMPLETE" });
        if (i < totalSections - 1) {
          actor.send({ type: "SEEK_COMPLETE" });
        }
      }

      const snapshot = actor.getSnapshot();
      expect(snapshot.matches({ reviewing: { smartPlayActive: "allSectionsComplete" } })).toBe(
        true
      );
    });
  });

  describe("Smart Play - Pause/Resume", () => {
    beforeEach(() => {
      const metadata = {
        filepath: "/test.mp3",
        duration: 300,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };
      actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
      actor.send({ type: "SEEK_COMPLETE" });
    });

    it("should pause on PAUSE event", () => {
      actor.send({ type: "PAUSE" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.matches({ reviewing: { smartPlayActive: "paused" } })).toBe(true);
      expect(snapshot.context.isPlaying).toBe(false);
    });

    it("should resume on PLAY event from paused state", () => {
      actor.send({ type: "PAUSE" });
      actor.send({ type: "PLAY" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.matches({ reviewing: { smartPlayActive: "playingSection" } })).toBe(true);
    });

    it("should maintain section index when paused", () => {
      actor.send({ type: "SMART_PLAY_NEXT" });
      actor.send({ type: "SEEK_COMPLETE" });
      const indexBeforePause = actor.getSnapshot().context.smartPlay.currentSectionIndex;

      actor.send({ type: "PAUSE" });
      const indexAfterPause = actor.getSnapshot().context.smartPlay.currentSectionIndex;

      expect(indexAfterPause).toBe(indexBeforePause);
    });
  });

  describe("Smart Play - Stop", () => {
    beforeEach(() => {
      const metadata = {
        filepath: "/test.mp3",
        duration: 300,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };
      actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
      actor.send({ type: "SEEK_COMPLETE" });
    });

    it("should transition to normalMode on SMART_PLAY_STOP", () => {
      actor.send({ type: "SMART_PLAY_STOP" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.matches({ reviewing: "normalMode" })).toBe(true);
    });
  });

  describe("Preset Management", () => {
    // TODO: Most preset management features are not yet implemented in the state machine.
    // The following events have action implementations but are not registered in any state handlers:
    // - PRESET_CREATE, PRESET_UPDATE, PRESET_DELETE, PRESET_DUPLICATE
    // Only PRESET_SELECT is implemented and only works in the reviewing state.

    it("should switch preset on PRESET_SELECT when in reviewing state", () => {
      // Load a track to enter reviewing state
      const metadata = {
        filepath: "/test.mp3",
        duration: 300,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };
      actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
      actor.send({ type: "SEEK_COMPLETE" });

      // Now switch preset
      actor.send({ type: "PRESET_SELECT", presetId: "quick-scan" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.settings.activePresetId).toBe("quick-scan");
      expect(snapshot.context.smartPlay.activePreset.id).toBe("quick-scan");
    });

    it("should reset section index when switching presets", () => {
      const metadata = {
        filepath: "/test.mp3",
        duration: 300,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };
      actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
      actor.send({ type: "SEEK_COMPLETE" });

      // Navigate to section 2
      actor.send({ type: "SMART_PLAY_NEXT" });
      actor.send({ type: "SEEK_COMPLETE" });
      actor.send({ type: "SMART_PLAY_NEXT" });
      actor.send({ type: "SEEK_COMPLETE" });

      // Switch preset
      actor.send({ type: "PRESET_SELECT", presetId: "quick-scan" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.smartPlay.currentSectionIndex).toBe(0);
    });
  });

  describe("Track Decisions", () => {
    beforeEach(() => {
      const metadata = {
        filepath: "/test.mp3",
        duration: 300,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };
      actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
      // Complete seeking to get into playingSection state
      actor.send({ type: "SEEK_COMPLETE" });
    });

    it("should transition to loadingTrack on LIKE (slow path - no prefetch)", () => {
      actor.send({ type: "LIKE" });

      const snapshot = actor.getSnapshot();
      // Slow path: no prefetch ready, goes to loadingTrack
      expect(snapshot.matches("loadingTrack")).toBe(true);
      expect(snapshot.context.currentIndex).toBe(1);
      expect(snapshot.context.sessionStats.liked).toBe(1);
    });

    it("should transition to loadingTrack on DISLIKE (slow path - no prefetch)", () => {
      actor.send({ type: "DISLIKE" });

      const snapshot = actor.getSnapshot();
      // Slow path: no prefetch ready, goes to loadingTrack
      expect(snapshot.matches("loadingTrack")).toBe(true);
      expect(snapshot.context.currentIndex).toBe(1);
      expect(snapshot.context.sessionStats.disliked).toBe(1);
    });

    it("should transition to loadingTrack on SKIP (slow path - no prefetch)", () => {
      actor.send({ type: "SKIP" });

      const snapshot = actor.getSnapshot();
      // Slow path: no prefetch ready, goes to loadingTrack
      expect(snapshot.matches("loadingTrack")).toBe(true);
      expect(snapshot.context.currentIndex).toBe(1);
      expect(snapshot.context.sessionStats.skipped).toBe(1);
    });

    it("should transition to loadingTrack on EDIT (slow path - no prefetch)", () => {
      actor.send({ type: "EDIT" });

      const snapshot = actor.getSnapshot();
      // Slow path: no prefetch ready, goes to loadingTrack
      expect(snapshot.matches("loadingTrack")).toBe(true);
      expect(snapshot.context.currentIndex).toBe(1);
      expect(snapshot.context.sessionStats.edited).toBe(1);
    });

    it("should transition to done on QUIT", () => {
      actor.send({ type: "QUIT" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.matches("done")).toBe(true);
    });
  });
});
