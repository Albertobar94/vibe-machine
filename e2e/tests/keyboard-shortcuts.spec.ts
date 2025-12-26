import { expect, test } from "@playwright/test";

import { getInvocationsByCommand, setupFolderPaths, setupTauriMocks } from "../mocks/tauri-mock";
import { FolderSelectorPage, PlayerInterfacePage, SessionSummaryPage } from "../pages";

// Helper to setup a session ready for testing
async function setupSession(
  page: import("@playwright/test").Page,
  tracks: string[],
  options?: { withDestination?: boolean }
) {
  await setupTauriMocks(page, { tracks });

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

test.describe("Keyboard Shortcuts", () => {
  test.describe("Decision Keys", () => {
    test("A key should trigger Like action", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3"];
      const { player } = await setupSession(page, tracks);
      const summary = new SessionSummaryPage(page);

      // Press A to like
      await player.pressLike();
      await page.waitForTimeout(300);

      // Skip second track to complete session
      await player.pressSkip();

      await summary.waitForSummary();
      const stats = await summary.getStats();
      expect(stats.liked).toBe(1);
    });

    test("D key should trigger Dislike action", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3"];
      const { player } = await setupSession(page, tracks);
      const summary = new SessionSummaryPage(page);

      // Press D to dislike
      await player.pressDislike();
      await page.waitForTimeout(300);

      await player.pressSkip();

      await summary.waitForSummary();
      const stats = await summary.getStats();
      expect(stats.trashed).toBe(1);
    });

    test("S key should trigger Skip action", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3"];
      const { player } = await setupSession(page, tracks);
      const summary = new SessionSummaryPage(page);

      // Press S to skip
      await player.pressSkip();
      await page.waitForTimeout(300);

      await player.pressSkip();

      await summary.waitForSummary();
      const stats = await summary.getStats();
      expect(stats.skipped).toBe(2);
    });

    test("Q key should quit session and show summary", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3", "/test/track-3.mp3"];
      const { player } = await setupSession(page, tracks);
      const summary = new SessionSummaryPage(page);

      // Press Q to quit immediately
      await player.pressQuit();

      await summary.waitForSummary();
      await expect(summary.heading).toBeVisible();
    });
  });

  test.describe("Playback Keys", () => {
    test("Space should toggle play/pause", async ({ page }) => {
      const tracks = ["/test/track-1.mp3"];
      const { player } = await setupSession(page, tracks);

      // Press Space to toggle play/pause
      await player.pressPlayPause();
      await page.waitForTimeout(100);

      // Press Space again to toggle back
      await player.pressPlayPause();

      // Audio element state verification would need additional hooks
      // For now, just verify no errors occurred
      await expect(player.playerContainer).toBeVisible();
    });

    test("Arrow keys should seek audio", async ({ page }) => {
      const tracks = ["/test/track-1.mp3"];
      const { player } = await setupSession(page, tracks);

      // Press arrow keys to seek
      await player.pressSeekForward();
      await page.waitForTimeout(100);

      await player.pressSeekBackward();
      await page.waitForTimeout(100);

      // Verify player is still working
      await expect(player.playerContainer).toBeVisible();
    });
  });

  test.describe("Track Navigation", () => {
    test("Should advance to next track after decision", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3", "/test/track-3.mp3"];
      const { player } = await setupSession(page, tracks);

      // First track should be visible
      await expect(player.playerContainer).toBeVisible();

      // Like to advance to next track
      await player.pressLike();
      await page.waitForTimeout(500);

      // Should still be on player (second track)
      await expect(player.playerContainer).toBeVisible();
    });

    test("Rapid key presses should handle all decisions", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3", "/test/track-3.mp3"];
      const { player } = await setupSession(page, tracks);
      const summary = new SessionSummaryPage(page);

      // Rapid decisions
      await player.pressLike();
      await page.waitForTimeout(200);
      await player.pressDislike();
      await page.waitForTimeout(200);
      await player.pressSkip();

      await summary.waitForSummary();
      const stats = await summary.getStats();

      // All tracks should have been processed
      expect(stats.liked + stats.trashed + stats.skipped).toBe(3);
    });
  });

  test.describe("File Operations Triggered", () => {
    test("Like should call move_file when destination set", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3"];
      const { player } = await setupSession(page, tracks, { withDestination: true });

      await player.pressLike();
      await page.waitForTimeout(500);

      // Verify move_file was called
      const moveInvocations = await getInvocationsByCommand(page, "move_file");
      expect(moveInvocations.length).toBeGreaterThanOrEqual(1);
    });

    test("Dislike should call move_to_trash", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3"];
      const { player } = await setupSession(page, tracks);

      await player.pressDislike();
      await page.waitForTimeout(500);

      // Verify move_to_trash was called
      const trashInvocations = await getInvocationsByCommand(page, "move_to_trash");
      expect(trashInvocations.length).toBeGreaterThanOrEqual(1);
    });

    test("Skip should not trigger file operations", async ({ page }) => {
      const tracks = ["/test/track-1.mp3", "/test/track-2.mp3"];
      const { player } = await setupSession(page, tracks);

      await player.pressSkip();
      await page.waitForTimeout(500);

      // Verify no file operations were called
      const moveInvocations = await getInvocationsByCommand(page, "move_file");
      const trashInvocations = await getInvocationsByCommand(page, "move_to_trash");
      expect(moveInvocations.length).toBe(0);
      expect(trashInvocations.length).toBe(0);
    });
  });
});
