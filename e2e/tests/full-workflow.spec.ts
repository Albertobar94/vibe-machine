import { expect, test } from "@playwright/test";

import { setupFolderPaths, setupTauriMocks } from "../mocks/tauri-mock";
import { FolderSelectorPage, PlayerInterfacePage, SessionSummaryPage } from "../pages";

test.describe("Full Workflow", () => {
  test("should complete a full session: folder selection -> track review -> summary", async ({
    page,
  }) => {
    // Setup mocks with 3 tracks
    const tracks = ["/test/track-1.mp3", "/test/track-2.mp3", "/test/track-3.mp3"];
    await setupTauriMocks(page, { tracks });

    // Initialize page objects
    const folderSelector = new FolderSelectorPage(page);
    const player = new PlayerInterfacePage(page);
    const summary = new SessionSummaryPage(page);

    // Step 1: Navigate to app
    await folderSelector.goto();
    await folderSelector.waitForPageLoad();

    // Step 2: Pre-populate folder paths via localStorage (bypasses native dialog)
    await setupFolderPaths(page, "/test", "/test/destination");
    await page.reload();
    await folderSelector.waitForPageLoad();

    // Step 3: Start session (folder should be pre-selected from localStorage)
    await expect(folderSelector.startSessionButton).toBeEnabled({ timeout: 5000 });
    await folderSelector.startSession();

    // Step 4: Wait for player to load and first track to appear
    await player.waitForTrackLoad();
    await expect(player.playerContainer).toBeVisible();

    // Step 5: Process tracks with different decisions
    // Track 1: Like (press 'a')
    await player.pressLike();
    await page.waitForTimeout(300);

    // Track 2: Dislike (press 'd')
    await player.pressDislike();
    await page.waitForTimeout(300);

    // Track 3: Skip (press 's')
    await player.pressSkip();
    await page.waitForTimeout(300);

    // Step 6: Verify summary screen
    await summary.waitForSummary();
    await expect(summary.heading).toBeVisible();
    await expect(summary.heading).toHaveText("Session Complete!");

    // Step 7: Verify stats
    const stats = await summary.getStats();
    expect(stats.liked).toBe(1);
    expect(stats.trashed).toBe(1);
    expect(stats.skipped).toBe(1);

    // Verify total tracks processed
    const total = await summary.getTotalTracksProcessed();
    expect(total).toBe(3);

    // Verify cleaned count (liked + trashed)
    const cleaned = await summary.getCleanedCount();
    expect(cleaned).toBe(2);
  });

  test("should handle all tracks liked scenario", async ({ page }) => {
    const tracks = ["/test/track-1.mp3", "/test/track-2.mp3"];
    await setupTauriMocks(page, { tracks });

    const folderSelector = new FolderSelectorPage(page);
    const player = new PlayerInterfacePage(page);
    const summary = new SessionSummaryPage(page);

    await folderSelector.goto();
    await setupFolderPaths(page, "/test");
    await page.reload();
    await folderSelector.waitForPageLoad();

    await expect(folderSelector.startSessionButton).toBeEnabled({ timeout: 5000 });
    await folderSelector.startSession();

    await player.waitForTrackLoad();

    // Like both tracks
    await player.pressLike();
    await page.waitForTimeout(300);
    await player.pressLike();
    await page.waitForTimeout(300);

    await summary.waitForSummary();
    const stats = await summary.getStats();
    expect(stats.liked).toBe(2);
    expect(stats.trashed).toBe(0);
    expect(stats.skipped).toBe(0);

    // 100% like rate should show sparkle
    const likePercentage = await summary.getLikePercentage();
    expect(likePercentage).toBe(100);
    await expect(summary.sparkleIcon).toBeVisible();
  });

  test("should restart session after completion", async ({ page }) => {
    const tracks = ["/test/track-1.mp3"];
    await setupTauriMocks(page, { tracks });

    const folderSelector = new FolderSelectorPage(page);
    const player = new PlayerInterfacePage(page);
    const summary = new SessionSummaryPage(page);

    await folderSelector.goto();
    await setupFolderPaths(page, "/test");
    await page.reload();
    await folderSelector.waitForPageLoad();

    await expect(folderSelector.startSessionButton).toBeEnabled({ timeout: 5000 });
    await folderSelector.startSession();

    await player.waitForTrackLoad();
    await player.pressSkip();

    await summary.waitForSummary();

    // Restart session
    await summary.restart();

    // Should be back at folder selector
    await folderSelector.waitForPageLoad();
    await expect(folderSelector.appTitle).toBeVisible();
  });

  test("should quit session early with Q key", async ({ page }) => {
    const tracks = ["/test/track-1.mp3", "/test/track-2.mp3", "/test/track-3.mp3"];
    await setupTauriMocks(page, { tracks });

    const folderSelector = new FolderSelectorPage(page);
    const player = new PlayerInterfacePage(page);
    const summary = new SessionSummaryPage(page);

    await folderSelector.goto();
    await setupFolderPaths(page, "/test");
    await page.reload();
    await folderSelector.waitForPageLoad();

    await expect(folderSelector.startSessionButton).toBeEnabled({ timeout: 5000 });
    await folderSelector.startSession();

    await player.waitForTrackLoad();

    // Process only first track
    await player.pressLike();
    await page.waitForTimeout(300);

    // Quit early
    await player.pressQuit();

    // Should show summary with partial stats
    await summary.waitForSummary();
    const stats = await summary.getStats();
    expect(stats.liked).toBe(1);

    // Total displays session track count (3), not just the processed count
    // The important thing is that liked=1 shows we quit early
    const total = await summary.getTotalTracksProcessed();
    expect(total).toBe(3);
  });

  test("should toggle shuffle mode", async ({ page }) => {
    await setupTauriMocks(page);

    const folderSelector = new FolderSelectorPage(page);

    await folderSelector.goto();
    await folderSelector.waitForPageLoad();

    // Initially OFF
    await expect(folderSelector.shuffleToggle).toHaveText("OFF");

    // Toggle ON
    await folderSelector.toggleShuffle();
    await expect(folderSelector.shuffleToggle).toHaveText("ON");

    // Toggle OFF again
    await folderSelector.toggleShuffle();
    await expect(folderSelector.shuffleToggle).toHaveText("OFF");
  });
});
