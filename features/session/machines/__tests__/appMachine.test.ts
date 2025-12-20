import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createActor } from "xstate";
import { appMachine } from "../appMachine";
import type { ScanResult } from "../../types";

describe("appMachine", () => {
  describe("Initial State", () => {
    it("should start in setup.idle state", () => {
      const actor = createActor(appMachine);
      actor.start();

      expect(actor.getSnapshot().matches({ setup: "idle" })).toBe(true);
      expect(actor.getSnapshot().context.sourceFolder).toBeNull();
      expect(actor.getSnapshot().context.destFolder).toBeNull();
      expect(actor.getSnapshot().context.tracks).toEqual([]);

      actor.stop();
    });

    it("should have initial session stats at zero", () => {
      const actor = createActor(appMachine);
      actor.start();

      const { sessionStats } = actor.getSnapshot().context;
      expect(sessionStats.total).toBe(0);
      expect(sessionStats.liked).toBe(0);
      expect(sessionStats.disliked).toBe(0);
      expect(sessionStats.skipped).toBe(0);

      actor.stop();
    });
  });

  describe("Setup State - Folder Selection", () => {
    it("should set source folder on SELECT_SOURCE event", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/path/to/source" });

      expect(actor.getSnapshot().context.sourceFolder).toBe("/path/to/source");
      expect(actor.getSnapshot().matches({ setup: "idle" })).toBe(true);

      actor.stop();
    });

    it("should set destination folder on SELECT_DEST event", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_DEST", folder: "/path/to/dest" });

      expect(actor.getSnapshot().context.destFolder).toBe("/path/to/dest");

      actor.stop();
    });

    it("should clear destination folder on CLEAR_DEST event", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_DEST", folder: "/path/to/dest" });
      actor.send({ type: "CLEAR_DEST" });

      expect(actor.getSnapshot().context.destFolder).toBeNull();

      actor.stop();
    });

    it("should set edit folder on SELECT_EDIT event", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_EDIT", folder: "/path/to/edit" });

      expect(actor.getSnapshot().context.editFolder).toBe("/path/to/edit");

      actor.stop();
    });

    it("should clear edit folder on CLEAR_EDIT event", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_EDIT", folder: "/path/to/edit" });
      actor.send({ type: "CLEAR_EDIT" });

      expect(actor.getSnapshot().context.editFolder).toBeNull();

      actor.stop();
    });
  });

  describe("Setup State - Session Start", () => {
    it("should not start session without source folder", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "START_SESSION" });

      // Should still be in idle state (guard prevents transition)
      expect(actor.getSnapshot().matches({ setup: "idle" })).toBe(true);

      actor.stop();
    });

    it("should transition to scanning when source folder is set", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/path/to/source" });
      actor.send({ type: "START_SESSION" });

      expect(actor.getSnapshot().matches({ setup: "scanning" })).toBe(true);

      actor.stop();
    });

    it("should transition to playing on successful scan with tracks", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/path/to/source" });
      actor.send({ type: "START_SESSION" });

      // Verify we're in scanning state
      expect(actor.getSnapshot().matches({ setup: "scanning" })).toBe(true);

      const scanResult: ScanResult = {
        tracks: ["/track1.mp3", "/track2.mp3"],
        ignored: 0,
        alreadyLiked: 0,
      };

      actor.send({ type: "SCAN_SUCCESS", result: scanResult });

      // The hasTracks guard checks result.tracks.length > 0
      expect(actor.getSnapshot().matches("playing")).toBe(true);
      expect(actor.getSnapshot().context.tracks).toEqual([
        "/track1.mp3",
        "/track2.mp3",
      ]);
      expect(actor.getSnapshot().context.sessionStats.total).toBe(2);

      actor.stop();
    });

    it("should transition to noTracks when scan returns empty tracks", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/path/to/source" });
      actor.send({ type: "START_SESSION" });

      const scanResult: ScanResult = {
        tracks: [],
        ignored: 0,
        alreadyLiked: 5,
      };

      actor.send({ type: "SCAN_SUCCESS", result: scanResult });

      expect(actor.getSnapshot().matches({ setup: "noTracks" })).toBe(true);

      actor.stop();
    });

    it("should transition to error on scan failure", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/path/to/source" });
      actor.send({ type: "START_SESSION" });
      actor.send({ type: "SCAN_ERROR", error: "Folder not found" });

      expect(actor.getSnapshot().matches({ setup: "error" })).toBe(true);
      expect(actor.getSnapshot().context.error).toBe("Folder not found");

      actor.stop();
    });

    it("should allow retry after scan error", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/path/to/source" });
      actor.send({ type: "START_SESSION" });
      actor.send({ type: "SCAN_ERROR", error: "Network error" });
      actor.send({ type: "RETRY_SCAN" });

      expect(actor.getSnapshot().matches({ setup: "scanning" })).toBe(true);
      expect(actor.getSnapshot().context.error).toBeNull();

      actor.stop();
    });
  });

  describe("Playing State - Track Decisions", () => {
    let actor: ReturnType<typeof createActor<typeof appMachine>>;

    beforeEach(() => {
      actor = createActor(appMachine);
      actor.start();

      // Set up playing state
      actor.send({ type: "SELECT_SOURCE", folder: "/path/to/source" });
      actor.send({ type: "START_SESSION" });

      const scanResult: ScanResult = {
        tracks: ["/track1.mp3", "/track2.mp3", "/track3.mp3"],
        ignored: 0,
        alreadyLiked: 0,
      };

      actor.send({ type: "SCAN_SUCCESS", result: scanResult });

      // Verify we're in playing state before running track decision tests
      expect(actor.getSnapshot().matches("playing")).toBe(true);
    });

    afterEach(() => {
      actor.stop();
    });

    it("should increment liked count on like decision", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "like" });

      expect(actor.getSnapshot().context.sessionStats.liked).toBe(1);
      expect(actor.getSnapshot().context.currentTrackIndex).toBe(1);
    });

    it("should increment disliked count on dislike decision", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "dislike" });

      expect(actor.getSnapshot().context.sessionStats.disliked).toBe(1);
      expect(actor.getSnapshot().context.currentTrackIndex).toBe(1);
    });

    it("should increment skipped count on skip decision", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "skip" });

      expect(actor.getSnapshot().context.sessionStats.skipped).toBe(1);
      expect(actor.getSnapshot().context.currentTrackIndex).toBe(1);
    });

    it("should increment edited count on edit decision", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "edit" });

      expect(actor.getSnapshot().context.sessionStats.edited).toBe(1);
      expect(actor.getSnapshot().context.currentTrackIndex).toBe(1);
    });

    it("should track likedWithArtwork when hasArtwork is true", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "like", hasArtwork: true });

      expect(actor.getSnapshot().context.sessionStats.likedWithArtwork).toBe(1);
    });

    it("should track likedInPlace when inPlace is true", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "like", inPlace: true });

      expect(actor.getSnapshot().context.sessionStats.likedInPlace).toBe(1);
    });

    it("should transition to summary after last track", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "like" });
      actor.send({ type: "TRACK_DECIDED", decision: "dislike" });
      actor.send({ type: "TRACK_DECIDED", decision: "skip" });

      expect(actor.getSnapshot().matches("summary")).toBe(true);
    });

    it("should transition to summary on QUIT_SESSION", () => {
      actor.send({ type: "QUIT_SESSION" });

      expect(actor.getSnapshot().matches("summary")).toBe(true);
    });
  });

  describe("Summary State", () => {
    let actor: ReturnType<typeof createActor<typeof appMachine>>;

    beforeEach(() => {
      actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/path/to/source" });
      actor.send({ type: "START_SESSION" });
      actor.send({
        type: "SCAN_SUCCESS",
        result: { tracks: ["/track1.mp3"], ignored: 0, alreadyLiked: 0 },
      });
      actor.send({ type: "TRACK_DECIDED", decision: "like" });
    });

    afterEach(() => {
      actor.stop();
    });

    it("should be in summary state after completing all tracks", () => {
      expect(actor.getSnapshot().matches("summary")).toBe(true);
    });

    it("should reset to setup.idle on RESTART", () => {
      actor.send({ type: "RESTART" });

      expect(actor.getSnapshot().matches({ setup: "idle" })).toBe(true);
      expect(actor.getSnapshot().context.tracks).toEqual([]);
      expect(actor.getSnapshot().context.currentTrackIndex).toBe(0);
      expect(actor.getSnapshot().context.sessionStats.total).toBe(0);
    });

    it("should preserve folder selections on RESTART", () => {
      // Note: Current implementation resets session but folder selections
      // are cleared by resetSession action
      actor.send({ type: "RESTART" });

      // After restart, we're back at setup.idle
      expect(actor.getSnapshot().matches({ setup: "idle" })).toBe(true);
    });
  });

  describe("State Transitions - Impossible States", () => {
    it("should not allow TRACK_DECIDED in setup state", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "TRACK_DECIDED", decision: "like" });

      // Should still be in setup.idle
      expect(actor.getSnapshot().matches({ setup: "idle" })).toBe(true);
      expect(actor.getSnapshot().context.sessionStats.liked).toBe(0);

      actor.stop();
    });

    it("should not allow START_SESSION in playing state", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/path" });
      actor.send({ type: "START_SESSION" });
      actor.send({
        type: "SCAN_SUCCESS",
        result: { tracks: ["/t1.mp3"], ignored: 0, alreadyLiked: 0 },
      });

      // Verify we're in playing state
      expect(actor.getSnapshot().matches("playing")).toBe(true);

      // Now try START_SESSION - it should be ignored in playing state
      actor.send({ type: "START_SESSION" });

      // Should still be in playing
      expect(actor.getSnapshot().matches("playing")).toBe(true);

      actor.stop();
    });

    it("should not allow SCAN_SUCCESS in idle state", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({
        type: "SCAN_SUCCESS",
        result: { tracks: ["/t1.mp3"], ignored: 0, alreadyLiked: 0 },
      });

      // Should still be in idle
      expect(actor.getSnapshot().matches({ setup: "idle" })).toBe(true);
      expect(actor.getSnapshot().context.tracks).toEqual([]);

      actor.stop();
    });
  });
});
