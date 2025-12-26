import type { Locator, Page } from "@playwright/test";

export class PlayerInterfacePage {
  readonly page: Page;

  // Locators
  readonly playerContainer: Locator;
  readonly trackTitle: Locator;
  readonly trackArtist: Locator;
  readonly trackAlbum: Locator;
  readonly trackCounter: Locator;
  readonly operationQueueIndicator: Locator;
  readonly loadingSpinner: Locator;
  readonly noTracksMessage: Locator;
  readonly allCaughtUpMessage: Locator;
  readonly backButton: Locator;

  constructor(page: Page) {
    this.page = page;

    this.playerContainer = page.getByTestId("player-container");
    this.trackTitle = page.getByTestId("track-title");
    this.trackArtist = page.getByTestId("track-artist");
    this.trackAlbum = page.getByTestId("track-album");
    this.trackCounter = page.getByTestId("track-counter");
    this.operationQueueIndicator = page.getByTestId("operation-queue");
    this.loadingSpinner = page.locator("text=Scanning folder...");
    this.noTracksMessage = page.locator("text=No Tracks Found");
    this.allCaughtUpMessage = page.locator("text=All Caught Up!");
    this.backButton = page.locator("text=Back to Folder Selection");
  }

  async waitForTrackLoad() {
    await this.playerContainer.waitFor({ state: "visible", timeout: 10000 });
  }

  async waitForLoading() {
    await this.loadingSpinner.waitFor({ state: "visible" });
  }

  async waitForLoadingComplete() {
    await this.loadingSpinner.waitFor({ state: "hidden", timeout: 10000 });
  }

  // Keyboard shortcuts
  async pressLike() {
    await this.page.keyboard.press("a");
  }

  async pressDislike() {
    await this.page.keyboard.press("d");
  }

  async pressSkip() {
    await this.page.keyboard.press("s");
  }

  async pressQuit() {
    await this.page.keyboard.press("q");
  }

  async pressPlayPause() {
    await this.page.keyboard.press("Space");
  }

  async pressReplay() {
    await this.page.keyboard.press("r");
  }

  async pressSeekForward() {
    await this.page.keyboard.press("ArrowRight");
  }

  async pressSeekBackward() {
    await this.page.keyboard.press("ArrowLeft");
  }

  async pressEdit() {
    await this.page.keyboard.press("e");
  }

  async getCurrentTrackInfo(): Promise<{ title: string; artist: string }> {
    const title = (await this.trackTitle.textContent()) || "";
    const artist = (await this.trackArtist.textContent()) || "";
    return { title, artist };
  }

  async getTrackCounter(): Promise<string> {
    return (await this.trackCounter.textContent()) || "";
  }

  async isPlayerVisible(): Promise<boolean> {
    return this.playerContainer.isVisible();
  }

  async isNoTracksVisible(): Promise<boolean> {
    return this.noTracksMessage.isVisible();
  }

  async isAllCaughtUpVisible(): Promise<boolean> {
    return this.allCaughtUpMessage.isVisible();
  }

  async goBack() {
    await this.backButton.click();
  }

  async waitForTrackChange(previousTitle: string, timeout = 5000) {
    await this.page.waitForFunction(
      (prevTitle) => {
        const titleEl = document.querySelector('[data-testid="track-title"]');
        return titleEl && titleEl.textContent !== prevTitle;
      },
      previousTitle,
      { timeout }
    );
  }
}
