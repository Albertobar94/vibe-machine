import { beforeEach, describe, expect, it } from "vitest";
import { createActor } from "xstate";

import { appMachine } from "@/features/session/machines/appMachine";
import type { ScanResult } from "@/features/session/types";

describe("appMachine", () => {
  describe("Initial State", () => {
    it("starts in setup.idle state", () => {
      const actor = createActor(appMachine);
      actor.start();

      expect(actor.getSnapshot().value).toEqual({ setup: "idle" });
      actor.stop();
    });

    it("has null source and destination folders initially", () => {
      const actor = createActor(appMachine);
      actor.start();

      const context = actor.getSnapshot().context;
      expect(context.sourceFolder).toBeNull();
      expect(context.destFolder).toBeNull();
      actor.stop();
    });

    it("has empty tracks array initially", () => {
      const actor = createActor(appMachine);
      actor.start();

      const context = actor.getSnapshot().context;
      expect(context.tracks).toEqual([]);
      expect(context.trackIds).toEqual([]);
      actor.stop();
    });

    it("has initial session stats of zero", () => {
      const actor = createActor(appMachine);
      actor.start();

      const context = actor.getSnapshot().context;
      expect(context.sessionStats.total).toBe(0);
      expect(context.sessionStats.liked).toBe(0);
      expect(context.sessionStats.disliked).toBe(0);
      expect(context.sessionStats.skipped).toBe(0);
      actor.stop();
    });

    it("defaults to dig session mode", () => {
      const actor = createActor(appMachine);
      actor.start();

      expect(actor.getSnapshot().context.sessionMode).toBe("dig");
      actor.stop();
    });
  });

  describe("Setup State Transitions", () => {
    it("SELECT_SOURCE updates source folder", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/test/source" });

      expect(actor.getSnapshot().context.sourceFolder).toBe("/test/source");
      actor.stop();
    });

    it("SELECT_DEST updates destination folder", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_DEST", folder: "/test/dest" });

      expect(actor.getSnapshot().context.destFolder).toBe("/test/dest");
      actor.stop();
    });

    it("CLEAR_DEST clears destination folder", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_DEST", folder: "/test/dest" });
      actor.send({ type: "CLEAR_DEST" });

      expect(actor.getSnapshot().context.destFolder).toBeNull();
      actor.stop();
    });

    it("SET_SESSION_MODE updates session mode", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SET_SESSION_MODE", mode: "curate" });

      expect(actor.getSnapshot().context.sessionMode).toBe("curate");
      actor.stop();
    });

    it("START_SESSION with source folder transitions to scanning", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "SELECT_SOURCE", folder: "/test/source" });
      actor.send({ type: "START_SESSION" });

      expect(actor.getSnapshot().value).toEqual({ setup: "scanning" });
      actor.stop();
    });

    it("START_SESSION without source folder stays in idle (guard)", () => {
      const actor = createActor(appMachine);
      actor.start();

      actor.send({ type: "START_SESSION" });

      expect(actor.getSnapshot().value).toEqual({ setup: "idle" });
      actor.stop();
    });
  });

  describe("Scanning State Transitions", () => {
    let actor: ReturnType<typeof createActor<typeof appMachine>>;

    beforeEach(() => {
      actor = createActor(appMachine);
      actor.start();
      actor.send({ type: "SELECT_SOURCE", folder: "/test/source" });
      actor.send({ type: "START_SESSION" });
    });

    afterEach(() => {
      actor.stop();
    });

    it("SCAN_SUCCESS with tracks transitions to playing", () => {
      const scanResult: ScanResult = {
        tracks: ["/test/track1.mp3", "/test/track2.mp3"],
        trackIds: ["id1", "id2"],
        ignored: 0,
        alreadyLiked: 0,
      };

      actor.send({ type: "SCAN_SUCCESS", result: scanResult });

      expect(actor.getSnapshot().value).toBe("playing");
      expect(actor.getSnapshot().context.tracks).toEqual(scanResult.tracks);
      expect(actor.getSnapshot().context.trackIds).toEqual(scanResult.trackIds);
      expect(actor.getSnapshot().context.sessionStats.total).toBe(2);
    });

    it("SCAN_SUCCESS with no tracks transitions to noTracks", () => {
      const emptyResult: ScanResult = {
        tracks: [],
        trackIds: [],
        ignored: 0,
        alreadyLiked: 0,
      };

      actor.send({ type: "SCAN_SUCCESS", result: emptyResult });

      expect(actor.getSnapshot().value).toEqual({ setup: "noTracks" });
    });

    it("SCAN_ERROR transitions to error state", () => {
      actor.send({ type: "SCAN_ERROR", error: "Folder not found" });

      expect(actor.getSnapshot().value).toEqual({ setup: "error" });
      expect(actor.getSnapshot().context.error).toBe("Folder not found");
    });
  });

  describe("Error State Transitions", () => {
    let actor: ReturnType<typeof createActor<typeof appMachine>>;

    beforeEach(() => {
      actor = createActor(appMachine);
      actor.start();
      actor.send({ type: "SELECT_SOURCE", folder: "/test/source" });
      actor.send({ type: "START_SESSION" });
      actor.send({ type: "SCAN_ERROR", error: "Test error" });
    });

    afterEach(() => {
      actor.stop();
    });

    it("RETRY_SCAN transitions back to scanning", () => {
      actor.send({ type: "RETRY_SCAN" });

      expect(actor.getSnapshot().value).toEqual({ setup: "scanning" });
      expect(actor.getSnapshot().context.error).toBeNull();
    });

    it("RESTART transitions back to idle", () => {
      actor.send({ type: "RESTART" });

      expect(actor.getSnapshot().value).toEqual({ setup: "idle" });
    });
  });

  describe("Playing State Transitions", () => {
    let actor: ReturnType<typeof createActor<typeof appMachine>>;

    beforeEach(() => {
      actor = createActor(appMachine);
      actor.start();
      actor.send({ type: "SELECT_SOURCE", folder: "/test/source" });
      actor.send({ type: "START_SESSION" });
      actor.send({
        type: "SCAN_SUCCESS",
        result: {
          tracks: ["/test/track1.mp3", "/test/track2.mp3", "/test/track3.mp3"],
          trackIds: ["id1", "id2", "id3"],
          ignored: 0,
          alreadyLiked: 0,
        },
      });
    });

    afterEach(() => {
      actor.stop();
    });

    it("TRACK_DECIDED with like updates liked stats", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "like" });

      expect(actor.getSnapshot().context.sessionStats.liked).toBe(1);
    });

    it("TRACK_DECIDED with dislike updates disliked stats", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "dislike" });

      expect(actor.getSnapshot().context.sessionStats.disliked).toBe(1);
    });

    it("TRACK_DECIDED with skip updates skipped stats", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "skip" });

      expect(actor.getSnapshot().context.sessionStats.skipped).toBe(1);
    });

    it("TRACK_DECIDED with edit updates edited stats", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "edit" });

      expect(actor.getSnapshot().context.sessionStats.edited).toBe(1);
    });

    it("TRACK_DECIDED increments track index when more tracks exist", () => {
      expect(actor.getSnapshot().context.currentTrackIndex).toBe(0);

      actor.send({ type: "TRACK_DECIDED", decision: "like" });

      expect(actor.getSnapshot().context.currentTrackIndex).toBe(1);
      expect(actor.getSnapshot().value).toBe("playing");
    });

    it("last track TRACK_DECIDED transitions to summary", () => {
      // Process first two tracks
      actor.send({ type: "TRACK_DECIDED", decision: "like" });
      actor.send({ type: "TRACK_DECIDED", decision: "dislike" });
      // Process last track
      actor.send({ type: "TRACK_DECIDED", decision: "skip" });

      expect(actor.getSnapshot().value).toBe("summary");
    });

    it("QUIT_SESSION transitions to summary", () => {
      actor.send({ type: "QUIT_SESSION" });

      expect(actor.getSnapshot().value).toBe("summary");
    });

    it("accumulates stats across multiple decisions", () => {
      actor.send({ type: "TRACK_DECIDED", decision: "like" });
      actor.send({ type: "TRACK_DECIDED", decision: "dislike" });
      actor.send({ type: "TRACK_DECIDED", decision: "skip" });

      const stats = actor.getSnapshot().context.sessionStats;
      expect(stats.liked).toBe(1);
      expect(stats.disliked).toBe(1);
      expect(stats.skipped).toBe(1);
    });
  });

  describe("Summary State Transitions", () => {
    let actor: ReturnType<typeof createActor<typeof appMachine>>;

    beforeEach(() => {
      actor = createActor(appMachine);
      actor.start();
      actor.send({ type: "SELECT_SOURCE", folder: "/test/source" });
      actor.send({ type: "START_SESSION" });
      actor.send({
        type: "SCAN_SUCCESS",
        result: {
          tracks: ["/test/track1.mp3"],
          trackIds: ["id1"],
          ignored: 0,
          alreadyLiked: 0,
        },
      });
      actor.send({ type: "TRACK_DECIDED", decision: "like" });
      // Now in summary state
    });

    afterEach(() => {
      actor.stop();
    });

    it("RESTART transitions back to setup.idle", () => {
      actor.send({ type: "RESTART" });

      expect(actor.getSnapshot().value).toEqual({ setup: "idle" });
    });

    it("RESTART clears all session data", () => {
      actor.send({ type: "RESTART" });

      const context = actor.getSnapshot().context;
      expect(context.tracks).toEqual([]);
      expect(context.trackIds).toEqual([]);
      expect(context.currentTrackIndex).toBe(0);
      expect(context.sessionStats.liked).toBe(0);
      expect(context.sessionStats.disliked).toBe(0);
      expect(context.sessionStats.skipped).toBe(0);
      expect(context.error).toBeNull();
    });

    it("preserves folder selections after RESTART", () => {
      actor.send({ type: "RESTART" });

      const context = actor.getSnapshot().context;
      // Source folder should be preserved from initial setup
      expect(context.sourceFolder).toBe("/test/source");
    });
  });

  describe("noTracks State Transitions", () => {
    let actor: ReturnType<typeof createActor<typeof appMachine>>;

    beforeEach(() => {
      actor = createActor(appMachine);
      actor.start();
      actor.send({ type: "SELECT_SOURCE", folder: "/test/source" });
      actor.send({ type: "START_SESSION" });
      actor.send({
        type: "SCAN_SUCCESS",
        result: {
          tracks: [],
          trackIds: [],
          ignored: 5,
          alreadyLiked: 3,
        },
      });
    });

    afterEach(() => {
      actor.stop();
    });

    it("RESTART transitions back to idle", () => {
      actor.send({ type: "RESTART" });

      expect(actor.getSnapshot().value).toEqual({ setup: "idle" });
    });
  });
});
