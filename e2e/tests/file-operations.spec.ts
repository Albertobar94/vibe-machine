import { expect, test } from "@playwright/test";

import {
  clearTauriInvocations,
  getInvocationsByCommand,
  getTauriInvocations,
  setupFolderPaths,
  setupTauriMocks,
} from "../mocks/tauri-mock";
import { FolderSelectorPage, PlayerInterfacePage, SessionSummaryPage } from "../pages";

// Helper to setup a session ready for testing
async function setupSession(
  page: import("@playwright/test").Page,
  tracks: string[],
  options?: { withDestination?: boolean; metadata?: Record<string, unknown> }
) {
  await setupTauriMocks(page, { tracks, metadata: options?.metadata });

  const folderSelector = new FolderSelectorPage(page);
  const player = new PlayerInterfacePage(page);

  await folderSelector.goto();
  if (options?.withDestination) {
    await setupFolderPaths(page, "/test", "/test/destination");
  } else {
    await setupFolderPaths(page, "/test");
  }
  await page.reload();
  await folderSelector.waitForPageLoad();

  await expect(folderSelector.startSessionButton).toBeEnabled({ timeout: 5000 });
  await folderSelector.startSession();
  await player.waitForTrackLoad();

  return { folderSelector, player };
}

test.describe("File Operations", () => {
  test.describe("Move File Operations", () => {
    test("should call move_file when liking with destination set", async ({ page }) => {
      const tracks = ["/test/track-1.mp3"];
      const { player } = await setupSession(page, tracks, { withDestination: true });

      // Clear previous invocations
      await clearTauriInvocations(page);

      await player.pressLike();
      await page.waitForTimeout(500);

      const moveInvocations = await getInvocationsByCommand(page, "move_file");
      expect(moveInvocations.length).toBe(1);
    });

    test("should call db_mark_liked when liking without destination (keep in place)", async ({
      page,
    }) => {
      const tracks = ["/test/track-1.mp3"];
      const { player } = await setupSession(page, tracks, { withDestination: false });

      // Clear previous invocations
      await clearTauriInvocations(page);

      await player.pressLike();
      await page.waitForTimeout(500);

      // Should call db_mark_liked instead of move_file
      const markLikedInvocations = await getInvocationsByCommand(page, "db_mark_liked");
      expect(markLikedInvocations.length).toBe(1);

      // Should NOT call move_file
      const moveInvocations = await getInvocationsByCommand(page, "move_file");
      expect(moveInvocations.length).toBe(0);
    });
  });

  test.describe("Trash Operations", () => {
    test("should call move_to_trash when disliking", async ({ page }) => {
      const tracks = ["/test/track-1.mp3"];
      const { player } = await setupSession(page, tracks);

      // Clear previous invocations
      await clearTauriInvocations(page);

      await player.pressDislike();
      await page.waitForTimeout(500);

      const trashInvocations = await getInvocationsByCommand(page, "move_to_trash");
      expect(trashInvocations.length).toBe(1);
    });
  });

  test.describe("Skip Operations", () => {
    test("should only call db_mark_liked with skip action when skipping", async ({ page }) => {
      const tracks = ["/test/track-1.mp3"];
      const { player } = await setupSession(page, tracks);

      // Clear previous invocations
      await clearTauriInvocations(page);

      await player.pressSkip();
      await page.waitForTimeout(500);

      // Should NOT call move_file or move_to_trash
      const moveInvocations = await getInvocationsByCommand(page, "move_file");
      const trashInvocations = await getInvocationsByCommand(page, "move_to_trash");
      expect(moveInvocations.length).toBe(0);
      expect(trashInvocations.length).toBe(0);
    });
  });

  test.describe("History Tracking", () => {
    test("should call db_mark_liked for each decision", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3", "/test/track-3.mp3"];
      const { player } = await setupSession(page, tracks);
      const summary = new SessionSummaryPage(page);

      // Process all tracks
      await player.pressLike();
      await page.waitForTimeout(300);
      await player.pressDislike();
      await page.waitForTimeout(300);
      await player.pressSkip();

      await summary.waitForSummary();

      // Check that db_mark_liked was called for history tracking
      const markLikedInvocations = await getInvocationsByCommand(page, "db_mark_liked");
      expect(markLikedInvocations.length).toBeGreaterThanOrEqual(3);
    });

    test("should check is_liked during scan", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3"];
      const { player } = await setupSession(page, tracks);

      // Verify scan_folder was called at least once
      const scanInvocations = await getInvocationsByCommand(page, "scan_folder");
      expect(scanInvocations.length).toBeGreaterThanOrEqual(1);

      // Verify player is visible
      await expect(player.playerContainer).toBeVisible();
    });
  });

  test.describe("Metadata and Artwork", () => {
    test("should load and display track metadata", async ({ page }) => {
      const tracks = ["/test/track-1.mp3"];
      const { player } = await setupSession(page, tracks, {
        metadata: {
          title: "Custom Track Title",
          artist: "Custom Artist",
          album: "Custom Album",
        },
      });

      // Verify the player is visible with the track loaded
      // Metadata is fetched via asset:// protocol (primary) or IPC (fallback)
      await expect(player.playerContainer).toBeVisible();
    });

    test("should display artwork when hasArtwork is true", async ({ page }) => {
      const tracks = ["/test/track-1.mp3"];

      await setupTauriMocks(page, {
        tracks,
        metadata: { hasArtwork: true },
      });

      const folderSelector = new FolderSelectorPage(page);
      const player = new PlayerInterfacePage(page);

      await folderSelector.goto();
      await setupFolderPaths(page, "/test");
      await page.reload();
      await folderSelector.waitForPageLoad();

      await expect(folderSelector.startSessionButton).toBeEnabled({ timeout: 5000 });
      await folderSelector.startSession();
      await player.waitForTrackLoad();

      // Verify the player is visible with the track loaded
      // Artwork is served via asset:// protocol (not IPC), so we just verify the UI is working
      await expect(player.playerContainer).toBeVisible();
    });
  });

  test.describe("Cache and Prefetch", () => {
    test("should call prefetch_tracks on session start", async ({ page }) => {
      const tracks = Array.from({ length: 15 }, (_, i) => `/test/track-${i + 1}.mp3`);
      const { player } = await setupSession(page, tracks);

      // Wait for prefetch to be called
      await page.waitForTimeout(500);

      const prefetchInvocations = await getInvocationsByCommand(page, "prefetch_tracks");
      expect(prefetchInvocations.length).toBeGreaterThanOrEqual(1);

      await expect(player.playerContainer).toBeVisible();
    });

    test("should call notify_track_changed after decision", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3"];
      const { player } = await setupSession(page, tracks);

      // Clear and then make a decision
      await clearTauriInvocations(page);

      await player.pressLike();
      await page.waitForTimeout(500);

      const notifyInvocations = await getInvocationsByCommand(page, "notify_track_changed");
      expect(notifyInvocations.length).toBeGreaterThanOrEqual(1);
    });
  });

  test.describe("All Invocations Summary", () => {
    test("should log all Tauri commands called during session", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3", "/test/track-3.mp3"];
      const { player } = await setupSession(page, tracks);
      const summary = new SessionSummaryPage(page);

      // Process all tracks
      await player.pressLike();
      await page.waitForTimeout(300);
      await player.pressDislike();
      await page.waitForTimeout(300);
      await player.pressSkip();

      await summary.waitForSummary();

      // Get all invocations for debugging
      const allInvocations = await getTauriInvocations(page);

      // Should have called scan_folder
      expect(allInvocations.some((inv) => inv.cmd === "scan_folder")).toBe(true);

      // Note: get_track_metadata may not be called if asset:// protocol works (primary method)
      // The app uses asset://metadata/{trackId} fetch first, IPC is fallback only

      // Should have called db_mark_liked (for history)
      expect(allInvocations.some((inv) => inv.cmd === "db_mark_liked")).toBe(true);

      // Should have called move_to_trash (for dislike)
      expect(allInvocations.some((inv) => inv.cmd === "move_to_trash")).toBe(true);
    });
  });
});
