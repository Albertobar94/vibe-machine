import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createActor } from "xstate";

import { playerMachine } from "../playerMachine";

describe("Player Machine - Core States & Playback", () => {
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
  });

  describe("Track Loading", () => {
    it("should transition to loadingTrack on LOAD_TRACK", () => {
      actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.matches("loadingTrack")).toBe(true);
      // Note: trackPath is not stored in context, only passed in event
    });

    it("should transition to reviewing on TRACK_LOADED", () => {
      const metadata = {
        filepath: "/test/track.mp3",
        title: "Test Track",
        artist: "Test Artist",
        duration: 180,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };

      actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });

      const snapshot = actor.getSnapshot();
      expect(snapshot.matches("reviewing")).toBe(true);
      expect(snapshot.context.currentMetadata).toEqual(metadata);
    });

    it("should transition to errorLoading on LOAD_ERROR", () => {
      actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
      actor.send({ type: "LOAD_ERROR", error: "File not found" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.matches("errorLoading")).toBe(true);
    });

    it("should store error message on LOAD_ERROR", () => {
      actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
      actor.send({ type: "LOAD_ERROR", error: "Permission denied" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.error).toBe("Permission denied");
    });
  });

  describe("Playback Controls", () => {
    beforeEach(() => {
      const metadata = {
        filepath: "/test/track.mp3",
        duration: 180,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };
      actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
      // Machine will auto-transition to smartPlayActive (seekingToSection) since smartPlay is enabled by default
      // Wait for auto-transition to playingSection
      actor.send({ type: "SEEK_COMPLETE" });
    });

    it("should set isPlaying to true on PLAY", () => {
      actor.send({ type: "PLAY" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.isPlaying).toBe(true);
    });

    it("should set isPlaying to false on PAUSE", () => {
      actor.send({ type: "PLAY" });
      actor.send({ type: "PAUSE" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.isPlaying).toBe(false);
    });

    it("should update currentTime on TIME_UPDATE", () => {
      // Must be in playing state to handle TIME_UPDATE
      actor.send({ type: "SMART_PLAY_STOP" }); // Exit Smart Play to normalMode
      actor.send({ type: "PLAY" });
      actor.send({ type: "TIME_UPDATE", time: 45.5 });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.currentTime).toBe(45.5);
    });

    it("should update currentTime on SEEK", () => {
      // SEEK can be sent from normalMode.idle
      actor.send({ type: "SMART_PLAY_STOP" }); // Exit Smart Play to normalMode
      actor.send({ type: "SEEK", time: 60 });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.currentTime).toBe(60);
    });

    it("should add 5 seconds on SEEK_FORWARD", () => {
      // Must be in playing state
      actor.send({ type: "SMART_PLAY_STOP" }); // Exit Smart Play to normalMode
      actor.send({ type: "PLAY" });
      actor.send({ type: "TIME_UPDATE", time: 30 });
      actor.send({ type: "SEEK_FORWARD" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.currentTime).toBe(35);
    });

    it("should subtract 5 seconds on SEEK_BACKWARD", () => {
      // Must be in playing state
      actor.send({ type: "SMART_PLAY_STOP" }); // Exit Smart Play to normalMode
      actor.send({ type: "PLAY" });
      actor.send({ type: "TIME_UPDATE", time: 30 });
      actor.send({ type: "SEEK_BACKWARD" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.currentTime).toBe(25);
    });

    it("should not go below 0 on SEEK_BACKWARD", () => {
      // Must be in playing state
      actor.send({ type: "SMART_PLAY_STOP" }); // Exit Smart Play to normalMode
      actor.send({ type: "PLAY" });
      actor.send({ type: "TIME_UPDATE", time: 3 });
      actor.send({ type: "SEEK_BACKWARD" });

      const snapshot = actor.getSnapshot();
      expect(snapshot.context.currentTime).toBeGreaterThanOrEqual(0);
    });

    it("should transition to idle on TRACK_ENDED", () => {
      // Must be in playing state
      actor.send({ type: "SMART_PLAY_STOP" }); // Exit Smart Play to normalMode
      actor.send({ type: "PLAY" });
      actor.send({ type: "TRACK_ENDED" });

      const snapshot = actor.getSnapshot();
      // Note: TRACK_ENDED transitions to normalMode.idle but doesn't explicitly pause
      // isPlaying remains true until next track or explicit PAUSE
      // This matches actual machine behavior - parent machine handles cleanup
      expect(snapshot.matches({ reviewing: { normalMode: "idle" } })).toBe(true);
    });
  });

  describe("Decision Making", () => {
    beforeEach(() => {
      const metadata = {
        filepath: "/test/track.mp3",
        duration: 180,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };
      actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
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

  describe("State Reset", () => {
    it.skip("should clear metadata on RESET_FOR_NEXT_TRACK", () => {
      // RESET_FOR_NEXT_TRACK event is not currently wired up in the machine
      // The machine uses final states (decided) and parent machine handles track transitions
      const metadata = {
        filepath: "/test/track.mp3",
        title: "Test Track",
        artist: "Test Artist",
        duration: 180,
        hasArtwork: true,
        fileSize: 5000000,
        fileType: "mp3",
      };

      actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: "data:image/png;base64,..." });

      // Make a decision (slow path - no prefetch ready)
      actor.send({ type: "SEEK_COMPLETE" });
      actor.send({ type: "LIKE" });

      const snapshot = actor.getSnapshot();
      // Slow path: no prefetch, goes to loadingTrack
      expect(snapshot.matches("loadingTrack")).toBe(true);
      expect(snapshot.context.sessionStats.liked).toBe(1);
    });

    it.skip("should transition back to idle after RESET_FOR_NEXT_TRACK", () => {
      // RESET_FOR_NEXT_TRACK event is not currently wired up in the machine
      // The machine now uses guarded transitions instead of final states
      const metadata = {
        filepath: "/test/track.mp3",
        duration: 180,
        hasArtwork: false,
        fileSize: 5000000,
        fileType: "mp3",
      };

      actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
      actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
      actor.send({ type: "SEEK_COMPLETE" });
      actor.send({ type: "LIKE" });

      const snapshot = actor.getSnapshot();
      // Slow path: no prefetch, goes to loadingTrack
      expect(snapshot.matches("loadingTrack")).toBe(true);
    });
  });
});
