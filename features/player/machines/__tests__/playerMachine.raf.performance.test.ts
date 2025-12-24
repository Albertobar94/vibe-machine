import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createActor } from "xstate";

import { playerMachine } from "../playerMachine";

describe("Player Machine - RAF Performance Tests", () => {
  let actor: ReturnType<typeof createActor<typeof playerMachine>>;

  beforeEach(() => {
    actor = createActor(playerMachine, {
      input: { tracks: ["/test/track.mp3", "/test/track2.mp3", "/test/track3.mp3"] },
    });
    actor.start();

    // Mock requestAnimationFrame for testing
    vi.useFakeTimers();
  });

  afterEach(() => {
    actor.stop();
    vi.useRealTimers();
  });

  it("should handle section timer without causing frame drops", async () => {
    const metadata = {
      filepath: "/test/track.mp3",
      duration: 300,
      hasArtwork: false,
      fileSize: 5000000,
      fileType: "mp3",
    };

    actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
    actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
    actor.send({ type: "SEEK_COMPLETE" });

    // Start playing
    actor.send({ type: "PLAY" });

    const startTime = performance.now();

    // Simulate RAF calls for section timer
    for (let i = 0; i < 60; i++) {
      // Simulate 60 frames
      vi.advanceTimersByTime(16.67); // ~60fps
    }

    const endTime = performance.now();
    const duration = endTime - startTime;

    // Should process 60 frames in approximately 1 second (with some tolerance)
    // In real scenarios, each frame should be < 16ms to maintain 60fps
    expect(duration).toBeLessThan(2000); // Allow some overhead for test environment
  });

  it("should process section auto-advance efficiently", () => {
    const metadata = {
      filepath: "/test/track.mp3",
      duration: 300,
      hasArtwork: false,
      fileSize: 5000000,
      fileType: "mp3",
    };

    actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
    actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
    actor.send({ type: "SEEK_COMPLETE" });

    const startTime = performance.now();

    // Simulate section complete
    actor.send({ type: "SECTION_COMPLETE" });
    actor.send({ type: "SEEK_COMPLETE" });

    const endTime = performance.now();
    const duration = endTime - startTime;

    // Section advance should be near-instant
    expect(duration).toBeLessThan(50);
  });

  it("should maintain performance during rapid state updates", () => {
    const metadata = {
      filepath: "/test/track.mp3",
      duration: 300,
      hasArtwork: false,
      fileSize: 5000000,
      fileType: "mp3",
    };

    actor.send({ type: "LOAD_TRACK", trackPath: "/test/track.mp3" });
    actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
    actor.send({ type: "SEEK_COMPLETE" });

    const startTime = performance.now();

    // Simulate rapid TIME_UPDATE events (every frame)
    for (let i = 0; i < 100; i++) {
      actor.send({ type: "TIME_UPDATE", time: i * 0.016 });
    }

    const endTime = performance.now();
    const duration = endTime - startTime;

    // 100 TIME_UPDATE events should be processed very quickly
    expect(duration).toBeLessThan(100);
  });
});
