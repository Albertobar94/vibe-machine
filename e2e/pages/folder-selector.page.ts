import type { Locator, Page } from "@playwright/test";

export class FolderSelectorPage {
  readonly page: Page;

  // Locators
  readonly sourceFolderButton: Locator;
  readonly destinationFolderButton: Locator;
  readonly clearSourceButton: Locator;
  readonly clearDestinationButton: Locator;
  readonly shuffleToggle: Locator;
  readonly startSessionButton: Locator;
  readonly rootFolderSettingsToggle: Locator;
  readonly setRootFolderButton: Locator;
  readonly clearRootFolderButton: Locator;
  readonly recentSourcesToggle: Locator;
  readonly recentSourcesDropdown: Locator;
  readonly recentDestinationsToggle: Locator;
  readonly recentDestinationsDropdown: Locator;
  readonly profileBadge: Locator;
  readonly appTitle: Locator;

  constructor(page: Page) {
    this.page = page;

    this.sourceFolderButton = page.getByTestId("source-folder-button");
    this.destinationFolderButton = page.getByTestId("destination-folder-button");
    this.clearSourceButton = page.getByTestId("clear-source-button");
    this.clearDestinationButton = page.getByTestId("clear-destination-button");
    this.shuffleToggle = page.getByTestId("shuffle-toggle");
    this.startSessionButton = page.getByTestId("start-session-button");
    this.rootFolderSettingsToggle = page.getByTestId("root-folder-settings-toggle");
    this.setRootFolderButton = page.getByTestId("set-root-folder-button");
    this.clearRootFolderButton = page.getByTestId("clear-root-folder-button");
    this.recentSourcesToggle = page.getByTestId("recent-sources-toggle");
    this.recentSourcesDropdown = page.getByTestId("recent-sources-dropdown");
    this.recentDestinationsToggle = page.getByTestId("recent-destinations-toggle");
    this.recentDestinationsDropdown = page.getByTestId("recent-destinations-dropdown");
    this.profileBadge = page.locator("text=Profile:");
    // "VIBE MACHINE" is in a span, not a heading - use text selector instead
    this.appTitle = page.locator("text=VIBE MACHINE");
  }

  async goto() {
    await this.page.goto("/");
  }

  async selectSourceFolder() {
    await this.sourceFolderButton.click();
  }

  async selectDestinationFolder() {
    await this.destinationFolderButton.click();
  }

  async clearSource() {
    await this.clearSourceButton.click();
  }

  async clearDestination() {
    await this.clearDestinationButton.click();
  }

  async toggleShuffle() {
    await this.shuffleToggle.click();
  }

  async isShuffleEnabled(): Promise<boolean> {
    const text = await this.shuffleToggle.textContent();
    return text === "ON";
  }

  async startSession() {
    await this.startSessionButton.click();
  }

  async isStartButtonEnabled(): Promise<boolean> {
    return this.startSessionButton.isEnabled();
  }

  async openRootFolderSettings() {
    await this.rootFolderSettingsToggle.click();
  }

  async setRootFolder() {
    await this.setRootFolderButton.click();
  }

  async clearRootFolder() {
    await this.clearRootFolderButton.click();
  }

  async openRecentSources() {
    await this.recentSourcesToggle.click();
  }

  async selectRecentSource(index: number) {
    await this.recentSourcesDropdown.locator("button").nth(index).click();
  }

  async openRecentDestinations() {
    await this.recentDestinationsToggle.click();
  }

  async selectRecentDestination(index: number) {
    await this.recentDestinationsDropdown.locator("button").nth(index).click();
  }

  async getSourcePath(): Promise<string> {
    const text = await this.sourceFolderButton.textContent();
    return text || "";
  }

  async getDestinationPath(): Promise<string> {
    const text = await this.destinationFolderButton.textContent();
    return text || "";
  }

  async waitForPageLoad() {
    // Wait for the start session button which is always visible on setup page
    await this.startSessionButton.waitFor({ state: "visible", timeout: 15000 });
  }
}
