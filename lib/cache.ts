/**
 * LRU (Least Recently Used) Cache for artwork and metadata
 *
 * Per REFACTOR_PROMPT requirements:
 * - Artwork cached to memory (not disk)
 * - LRU cache with ~50 tracks capacity
 */

interface CacheEntry<T> {
  value: T;
  timestamp: number;
}

export class LRUCache<T> {
  private cache: Map<string, CacheEntry<T>>;
  private readonly maxSize: number;

  constructor(maxSize: number = 50) {
    this.cache = new Map();
    this.maxSize = maxSize;
  }

  get(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;

    // Move to end (most recently used)
    this.cache.delete(key);
    this.cache.set(key, { ...entry, timestamp: Date.now() });

    return entry.value;
  }

  set(key: string, value: T): void {
    // If key exists, update it
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }

    // If at capacity, remove oldest (first) entry
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        this.cache.delete(oldestKey);
      }
    }

    this.cache.set(key, { value, timestamp: Date.now() });
  }

  has(key: string): boolean {
    return this.cache.has(key);
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }

  /**
   * Get cache statistics
   */
  getStats(): { size: number; maxSize: number; hitRate?: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
    };
  }
}

// Singleton instances for artwork and metadata caching
export const artworkCache = new LRUCache<string>(50); // ~50 tracks, stores base64 strings
export const metadataCache = new LRUCache<unknown>(100); // ~100 tracks for metadata

/**
 * Get artwork with caching
 */
export async function getCachedArtwork(
  path: string,
  fetcher: (path: string) => Promise<string | null>
): Promise<string | null> {
  // Check cache first
  const cached = artworkCache.get(path);
  if (cached !== undefined) {
    return cached;
  }

  // Fetch and cache
  const artwork = await fetcher(path);
  if (artwork) {
    artworkCache.set(path, artwork);
  }

  return artwork;
}

/**
 * Get metadata with caching
 */
export async function getCachedMetadata<T>(
  path: string,
  fetcher: (path: string) => Promise<T>
): Promise<T> {
  // Check cache first
  const cached = metadataCache.get(path);
  if (cached !== undefined) {
    return cached as T;
  }

  // Fetch and cache
  const metadata = await fetcher(path);
  metadataCache.set(path, metadata);

  return metadata;
}

/**
 * Prefetch artwork for upcoming tracks
 * Call this with the next N track paths to preload artwork
 */
export async function prefetchArtwork(
  paths: string[],
  fetcher: (path: string) => Promise<string | null>
): Promise<void> {
  // Prefetch in parallel, but don't wait for all
  const prefetchPromises = paths.map(async (path) => {
    if (!artworkCache.has(path)) {
      try {
        const artwork = await fetcher(path);
        if (artwork) {
          artworkCache.set(path, artwork);
        }
      } catch {
        // Ignore prefetch errors
      }
    }
  });

  // Fire and forget - don't block on prefetch
  Promise.allSettled(prefetchPromises);
}

/**
 * Clear all caches (useful when changing source folder)
 */
export function clearAllCaches(): void {
  artworkCache.clear();
  metadataCache.clear();
}
