// Folder history management for UX improvements

import { logger } from "./logger";

const STORAGE_KEY = "vibe-machine-folder-history";
const MAX_HISTORY = 10;

// Stats cached for a folder
export interface FolderStats {
  trackCount: number;
  lastScanned: number; // timestamp
}

// Unified recent folder with metadata
export interface RecentFolder {
  path: string;
  trackCount?: number;
  lastAccessed: number; // timestamp
  usedAsSource: boolean;
  usedAsDestination: boolean;
}

export interface FolderHistory {
  rootFolder?: string;
  recentSources: string[];
  recentDestinations: string[];
  lastSource?: string;
  lastDestination?: string;
  folderStats: Record<string, FolderStats>; // path -> stats
}

function getHistory(): FolderHistory {
  const defaultHistory: FolderHistory = {
    recentSources: [],
    recentDestinations: [],
    folderStats: {},
  };

  if (typeof window === "undefined") {
    return defaultHistory;
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Ensure folderStats exists (migration from older versions)
      return { ...defaultHistory, ...parsed };
    }
  } catch (error) {
    logger.error("storage", "Failed to load folder history", { error });
  }

  return defaultHistory;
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

// Stats caching functions
export function getFolderStats(path: string): FolderStats | undefined {
  return getHistory().folderStats[path];
}

export function setFolderStats(path: string, trackCount: number): void {
  const history = getHistory();
  history.folderStats[path] = {
    trackCount,
    lastScanned: Date.now(),
  };
  saveHistory(history);
}

// Get all recent folders unified with metadata
export function getAllRecentFolders(): RecentFolder[] {
  const history = getHistory();
  const allPaths = new Set([...history.recentSources, ...history.recentDestinations]);

  const folders: RecentFolder[] = [];

  for (const path of allPaths) {
    const stats = history.folderStats[path];
    const sourceIndex = history.recentSources.indexOf(path);
    const destIndex = history.recentDestinations.indexOf(path);

    // Use the most recent access time based on position in lists (lower = more recent)
    // Position 0 is most recent, higher positions are older
    const sourceTime = sourceIndex >= 0 ? Date.now() - sourceIndex * 60000 : 0;
    const destTime = destIndex >= 0 ? Date.now() - destIndex * 60000 : 0;
    const lastAccessed = Math.max(sourceTime, destTime);

    folders.push({
      path,
      trackCount: stats?.trackCount,
      lastAccessed,
      usedAsSource: sourceIndex >= 0,
      usedAsDestination: destIndex >= 0,
    });
  }

  // Sort by lastAccessed (most recent first)
  return folders.sort((a, b) => b.lastAccessed - a.lastAccessed);
}

// Remove a folder from all lists
export function removeFolder(path: string): void {
  const history = getHistory();
  history.recentSources = history.recentSources.filter((p) => p !== path);
  history.recentDestinations = history.recentDestinations.filter((p) => p !== path);
  delete history.folderStats[path];

  if (history.lastSource === path) {
    history.lastSource = history.recentSources[0];
  }
  if (history.lastDestination === path) {
    history.lastDestination = history.recentDestinations[0];
  }

  saveHistory(history);
}
