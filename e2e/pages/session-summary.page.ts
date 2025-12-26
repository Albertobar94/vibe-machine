import type { Locator, Page } from "@playwright/test";

export class SessionSummaryPage {
  readonly page: Page;

  // Locators
  readonly heading: Locator;
  readonly totalTracks: Locator;
  readonly statLiked: Locator;
  readonly statTrashed: Locator;
  readonly statSkipped: Locator;
  readonly likePercentage: Locator;
  readonly sparkleIcon: Locator;
  readonly trophyIcon: Locator;
  readonly cleanedCount: Locator;
  readonly restartButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.heading = page.getByTestId("session-complete-heading");
    this.totalTracks = page.getByTestId("total-tracks");
    this.statLiked = page.getByTestId("stat-liked");
    this.statTrashed = page.getByTestId("stat-trashed");
    this.statSkipped = page.getByTestId("stat-skipped");
    this.likePercentage = page.getByTestId("like-percentage");
    this.sparkleIcon = page.getByTestId("sparkle-icon");
    this.trophyIcon = page.getByTestId("trophy-icon");
    this.cleanedCount = page.getByTestId("cleaned-count");
    this.restartButton = page.getByTestId("restart-button");
  }

  async waitForSummary() {
    await this.heading.waitFor({ state: "visible", timeout: 10000 });
  }

  async getStats(): Promise<{ liked: number; trashed: number; skipped: number }> {
    const likedText = await this.statLiked.locator("p.text-2xl").textContent();
    const trashedText = await this.statTrashed.locator("p.text-2xl").textContent();
    const skippedText = await this.statSkipped.locator("p.text-2xl").textContent();

    return {
      liked: parseInt(likedText || "0", 10),
      trashed: parseInt(trashedText || "0", 10),
      skipped: parseInt(skippedText || "0", 10),
    };
  }

  async getLikePercentage(): Promise<number> {
    const text = await this.likePercentage.textContent();
    return parseInt(text?.replace("%", "") || "0", 10);
  }

  async getTotalTracksProcessed(): Promise<number> {
    const text = await this.totalTracks.textContent();
    const match = text?.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  async getCleanedCount(): Promise<number> {
    const text = await this.cleanedCount.textContent();
    const match = text?.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  async isSparkleVisible(): Promise<boolean> {
    return this.sparkleIcon.isVisible();
  }

  async isTrophyVisible(): Promise<boolean> {
    return this.trophyIcon.isVisible();
  }

  async restart() {
    await this.restartButton.click();
  }

  async isSummaryVisible(): Promise<boolean> {
    return this.heading.isVisible();
  }
}
