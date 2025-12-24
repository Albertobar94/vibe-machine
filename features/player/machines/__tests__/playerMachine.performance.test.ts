import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createActor } from "xstate";

import { playerMachine } from "../playerMachine";

describe("Player Machine Performance", () => {
  let actor: ReturnType<typeof createActor<typeof playerMachine>>;

  beforeEach(() => {
    actor = createActor(playerMachine, {
      input: { tracks: ["/test.mp3", "/test2.mp3", "/test3.mp3"] },
    });
    actor.start();

    // Load a track to get into Smart Play mode
    const metadata = {
      filepath: "/test.mp3",
      duration: 300,
      hasArtwork: false,
      fileSize: 5000000,
      fileType: "mp3",
    };
    actor.send({ type: "LOAD_TRACK", trackPath: "/test.mp3" });
    actor.send({ type: "TRACK_LOADED", metadata, artwork: null });
  });

  afterEach(() => {
    actor.stop();
  });

  it("should complete section change within 100ms", () => {
    const start = performance.now();
    actor.send({ type: "SMART_PLAY_NEXT" });
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(100);
  });

  it("should not block UI with Smart Play state updates", () => {
    const iterations = 100;
    const start = performance.now();

    for (let i = 0; i < iterations; i++) {
      actor.send({ type: "SMART_PLAY_NEXT" });
      if (actor.getSnapshot().context.smartPlay.currentSectionIndex >= 3) {
        actor.send({ type: "SMART_PLAY_REPLAY" });
      }
    }

    const duration = performance.now() - start;
    const avgDuration = duration / iterations;

    // Average should be well under 10ms per operation
    expect(avgDuration).toBeLessThan(10);
  });

  it("should switch presets instantly (<50ms)", () => {
    const start = performance.now();
    actor.send({ type: "PRESET_SELECT", presetId: "quick-scan" });
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(50);
  });
});
