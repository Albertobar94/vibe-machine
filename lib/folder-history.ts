// Folder history management for UX improvements

import { logger } from "./logger";

const STORAGE_KEY = "vibe-machine-folder-history";
const MAX_HISTORY = 10;

export interface FolderHistory {
  rootFolder?: string;
  recentSources: string[];
  recentDestinations: string[];
  lastSource?: string;
  lastDestination?: string;
}

function getHistory(): FolderHistory {
  if (typeof window === "undefined") {
    return { recentSources: [], recentDestinations: [] };
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (error) {
    logger.error("storage", "Failed to load folder history", { error });
  }

  return { recentSources: [], recentDestinations: [] };
}

function saveHistory(history: FolderHistory): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch (error) {
    logger.error("storage", "Failed to save folder history", { error });
  }
}

function addToRecent(list: string[], path: string): string[] {
  // Remove if already exists
  const filtered = list.filter((p) => p !== path);
  // Add to beginning
  const updated = [path, ...filtered];
  // Limit to MAX_HISTORY
  return updated.slice(0, MAX_HISTORY);
}

export function getRootFolder(): string | undefined {
  return getHistory().rootFolder;
}

export function setRootFolder(path: string | undefined): void {
  const history = getHistory();
  history.rootFolder = path;
  saveHistory(history);
}

export function getRecentSources(): string[] {
  return getHistory().recentSources;
}

export function getRecentDestinations(): string[] {
  return getHistory().recentDestinations;
}

export function getLastSource(): string | undefined {
  return getHistory().lastSource;
}

export function getLastDestination(): string | undefined {
  return getHistory().lastDestination;
}

export function addSourceFolder(path: string): void {
  const history = getHistory();
  history.recentSources = addToRecent(history.recentSources, path);
  history.lastSource = path;
  saveHistory(history);
}

export function addDestinationFolder(path: string): void {
  const history = getHistory();
  history.recentDestinations = addToRecent(history.recentDestinations, path);
  history.lastDestination = path;
  saveHistory(history);
}

export function clearHistory(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

export function removeFromSources(path: string): void {
  const history = getHistory();
  history.recentSources = history.recentSources.filter((p) => p !== path);
  if (history.lastSource === path) {
    history.lastSource = history.recentSources[0];
  }
  saveHistory(history);
}

export function removeFromDestinations(path: string): void {
  const history = getHistory();
  history.recentDestinations = history.recentDestinations.filter((p) => p !== path);
  if (history.lastDestination === path) {
    history.lastDestination = history.recentDestinations[0];
  }
  saveHistory(history);
}
