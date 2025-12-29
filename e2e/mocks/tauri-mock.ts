import type { Page } from "@playwright/test";

// Storage key used by the app for folder history (single JSON object)
const STORAGE_KEY = "vibe-machine-folder-history";

export interface MockTrackMetadata {
  filepath: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  fileSize: number;
  fileType: string;
  hasArtwork: boolean;
  genre?: string;
  year?: number;
  bpm?: number;
  bitrate?: number;
  sampleRate?: number;
}

export interface MockScanResult {
  tracks: string[];
  trackIds: string[];
  ignored: number;
  alreadyLiked: number;
}

export interface TauriMockConfig {
  tracks?: string[];
  trackIds?: string[];
  metadata?: Partial<MockTrackMetadata>;
  artwork?: string | null;
  scanResult?: Partial<MockScanResult>;
  isLiked?: boolean;
  moveFileResult?: { success: boolean };
  trashResult?: { success: boolean };
  sourcePath?: string;
  destinationPath?: string;
}

const defaultMetadata: MockTrackMetadata = {
  filepath: "/test/track.mp3",
  title: "Test Track",
  artist: "Test Artist",
  album: "Test Album",
  duration: 180,
  fileSize: 5000000,
  fileType: "mp3",
  hasArtwork: false,
};

const defaultTracks = ["/test/track-1.mp3", "/test/track-2.mp3", "/test/track-3.mp3"];

export async function setupTauriMocks(page: Page, config: TauriMockConfig = {}) {
  const tracks = config.tracks ?? defaultTracks;
  const trackIds = config.trackIds ?? tracks.map((_, i) => `mock-track-id-${i}`);
  const sourcePath =
    config.sourcePath ?? (tracks[0] ? tracks[0].substring(0, tracks[0].lastIndexOf("/")) : "/test");
  const destinationPath = config.destinationPath ?? "/test/destination";

  // Mock the Tauri IPC system BEFORE page loads
  await page.addInitScript(
    ({
      tracks,
      trackIds,
      metadata,
      artwork,
      scanResult,
      isLiked,
      moveFileResult,
      trashResult,
      sourcePath,
      destinationPath,
    }) => {
      // Store invocation history for assertions
      const invocationHistory: Array<{ cmd: string; args: unknown }> = [];

      // Track current track index for metadata calls
      let currentTrackIndex = 0;

      // Dialog mock state - tracks which dialog to return for
      let dialogCallCount = 0;

      // Helper to handle invoke commands
      const handleInvoke = (cmd: string, args: Record<string, unknown>) => {
        invocationHistory.push({ cmd, args });
        // @ts-expect-error - Expose history for tests
        window.__TAURI_INVOCATIONS__ = invocationHistory;

        switch (cmd) {
          case "scan_folder":
            return {
              tracks,
              trackIds,
              ignored: scanResult?.ignored ?? 0,
              alreadyLiked: scanResult?.alreadyLiked ?? 0,
            };

          case "get_track_metadata": {
            const filepath = (args?.path || args?.filepath) as string;
            const index = tracks.indexOf(filepath);
            const trackNumber = index >= 0 ? index + 1 : currentTrackIndex + 1;
            currentTrackIndex = index >= 0 ? index : currentTrackIndex;

            return {
              filepath: filepath || metadata?.filepath || `/test/track-${trackNumber}.mp3`,
              title: metadata?.title || `Test Track ${trackNumber}`,
              artist: metadata?.artist || "Test Artist",
              album: metadata?.album || "Test Album",
              duration: metadata?.duration ?? 180,
              fileSize: metadata?.fileSize ?? 5000000,
              fileType: metadata?.fileType || "mp3",
              hasArtwork: metadata?.hasArtwork ?? false,
              genre: metadata?.genre,
              year: metadata?.year,
              bpm: metadata?.bpm,
              bitrate: metadata?.bitrate,
              sampleRate: metadata?.sampleRate,
            };
          }

          case "get_artwork":
            return artwork ?? null;

          case "move_file":
            return moveFileResult ?? true;

          case "move_to_trash":
            return trashResult ?? true;

          case "db_mark_liked":
            return undefined;

          case "db_is_liked":
            return isLiked ?? false;

          case "ensure_track_cached":
            return undefined;

          case "db_get_history":
            return [];

          case "db_get_history_stats":
            return { liked: 0, disliked: 0, skipped: 0 };

          case "db_clear_history":
            return 0;

          case "db_remove_from_history":
            return true;

          case "remove_artwork":
            return true;

          case "batch_move_files":
            return { successful: [], failed: [] };

          case "batch_trash_files":
            return { successful: [], failed: [] };

          case "get_history":
            return [];

          case "get_history_stats":
            return { liked: 0, disliked: 0, skipped: 0 };

          case "clear_history":
            return undefined;

          case "remove_from_history":
            return undefined;

          case "cache_track":
            return "mock-track-id";

          case "clear_cache":
            return undefined;

          case "notify_track_changed":
            return undefined;

          case "prefetch_tracks":
            return 0;

          case "get_cache_metrics":
            return {
              size: 0,
              capacity: 10,
              hitRate: 0,
              totalHits: 0,
              totalMisses: 0,
            };

          case "get_smart_play_timestamps":
            return [0, 30, 60, 90];

          case "validate_smart_play_settings":
            return { valid: true };

          case "plugin:dialog|open":
            // Dialog plugin - return source or destination based on call order
            dialogCallCount++;
            if (dialogCallCount === 1) {
              return sourcePath;
            }
            return destinationPath;

          default:
            console.warn(`Unknown Tauri command: ${cmd}`);
            return undefined;
        }
      };

      // Mock __TAURI_IPC__ - This is what @tauri-apps/api/tauri uses internally
      window.__TAURI_IPC__ = (message: {
        cmd: string;
        callback: number;
        error: number;
        [key: string]: unknown;
      }) => {
        const { cmd, callback, error, ...args } = message;

        try {
          const result = handleInvoke(cmd, args);
          // Call the callback with the result
          // @ts-expect-error - Dynamic callback access
          if (window[`_${callback}`]) {
            // @ts-expect-error - Dynamic callback access
            window[`_${callback}`](result);
          }
        } catch (err) {
          // Call the error callback
          // @ts-expect-error - Dynamic callback access
          if (window[`_${error}`]) {
            // @ts-expect-error - Dynamic callback access
            window[`_${error}`](err);
          }
        }
      };

      // Create the __TAURI__ global for other utilities (like convertFileSrc)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).__TAURI__ = {
        convertFileSrc: (filePath: string, protocol = "asset") => {
          return `${protocol}://localhost/${encodeURIComponent(filePath)}`;
        },
        // Dialog plugin namespace
        dialog: {
          open: async () => {
            dialogCallCount++;
            if (dialogCallCount === 1) {
              return sourcePath;
            }
            return destinationPath;
          },
        },
        // Event system
        event: {
          listen: () => Promise.resolve(() => {}),
          emit: () => Promise.resolve(),
          once: () => Promise.resolve(() => {}),
        },
      };

      // Also expose at top level for compatibility
      // @ts-expect-error - Expose history for tests
      window.__TAURI_INVOCATIONS__ = invocationHistory;

      // Mock HTMLAudioElement to handle asset:// URLs
      // Store original Audio constructor
      const OriginalAudio = window.Audio;

      // Create a mock audio class that handles asset:// URLs
      class MockAudio extends OriginalAudio {
        private _mockSrc = "";
        private _mockDuration = 180; // 3 minutes default

        constructor(src?: string) {
          super();
          if (src) {
            this.src = src;
          }
        }

        get src(): string {
          return this._mockSrc;
        }

        set src(value: string) {
          this._mockSrc = value;

          // If it's an asset:// URL, handle it specially
          if (value.startsWith("asset://audio/")) {
            // Don't set the actual src - just simulate loading
            // Use a data URL with a tiny silent audio instead
            const silentAudioDataUrl =
              "data:audio/mp3;base64,//uQxAAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
            super.src = silentAudioDataUrl;
          } else {
            super.src = value;
          }
        }

        get duration(): number {
          // Return mock duration for asset:// URLs
          if (this._mockSrc.startsWith("asset://audio/")) {
            return this._mockDuration;
          }
          return super.duration;
        }

        load(): void {
          if (this._mockSrc.startsWith("asset://audio/")) {
            // Simulate successful load by dispatching events
            setTimeout(() => {
              this.dispatchEvent(new Event("loadedmetadata"));
              this.dispatchEvent(new Event("canplay"));
              this.dispatchEvent(new Event("canplaythrough"));
            }, 10);
          } else {
            super.load();
          }
        }
      }

      // Replace Audio constructor
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).Audio = MockAudio;

      // Also patch createElement for audio elements
      const originalCreateElement = document.createElement.bind(document);
      document.createElement = ((tagName: string, options?: ElementCreationOptions) => {
        const element = originalCreateElement(tagName, options);
        if (tagName.toLowerCase() === "audio") {
          // Wrap the audio element to handle asset:// URLs
          const originalSrcDescriptor = Object.getOwnPropertyDescriptor(
            HTMLMediaElement.prototype,
            "src"
          );
          let mockSrc = "";

          Object.defineProperty(element, "src", {
            get() {
              return mockSrc;
            },
            set(value: string) {
              mockSrc = value;
              if (value.startsWith("asset://audio/")) {
                // Use a data URL with silent audio
                const silentAudioDataUrl =
                  "data:audio/mp3;base64,//uQxAAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
                if (originalSrcDescriptor?.set) {
                  originalSrcDescriptor.set.call(element, silentAudioDataUrl);
                }
              } else if (originalSrcDescriptor?.set) {
                originalSrcDescriptor.set.call(element, value);
              }
            },
            configurable: true,
          });

          // Mock duration for asset:// URLs
          Object.defineProperty(element, "duration", {
            get() {
              if (mockSrc.startsWith("asset://audio/")) {
                return 180; // 3 minutes
              }
              return originalSrcDescriptor ? (element as HTMLAudioElement).duration : 0;
            },
            configurable: true,
          });
        }
        return element;
      }) as typeof document.createElement;

      // Mock fetch for asset:// protocol URLs
      const originalFetch = window.fetch;
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();

        // Handle asset://metadata/{trackId} requests
        if (url.startsWith("asset://metadata/")) {
          const trackId = url.replace("asset://metadata/", "");
          const trackIndex = trackIds.indexOf(trackId);
          const filepath = trackIndex >= 0 ? tracks[trackIndex] : tracks[0] || "/test/track.mp3";
          const trackNumber = trackIndex >= 0 ? trackIndex + 1 : 1;

          return new Response(
            JSON.stringify({
              metadata: {
                filepath,
                title: metadata?.title || `Test Track ${trackNumber}`,
                artist: metadata?.artist || "Test Artist",
                album: metadata?.album || "Test Album",
                duration: metadata?.duration ?? 180,
                fileSize: metadata?.fileSize ?? 5000000,
                fileType: metadata?.fileType || "mp3",
                hasArtwork: metadata?.hasArtwork ?? false,
              },
              trackId,
            }),
            {
              status: 200,
              headers: { "Content-Type": "application/json" },
            }
          );
        }

        // Handle asset://artwork/{trackId} requests
        if (url.startsWith("asset://artwork/")) {
          if (artwork) {
            // Return base64 decoded artwork as image
            const binaryString = atob(artwork);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
              bytes[i] = binaryString.charCodeAt(i);
            }
            return new Response(bytes, {
              status: 200,
              headers: { "Content-Type": "image/png" },
            });
          }
          return new Response(null, { status: 404 });
        }

        // Handle asset://audio/{trackId} requests - return a tiny valid MP3
        if (url.startsWith("asset://audio/")) {
          // Minimal valid MP3 file (silence, ~200 bytes)
          // This is a valid MP3 frame header followed by silence data
          const silentMp3Base64 =
            "//uQxAAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV";
          const binaryString = atob(silentMp3Base64);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          return new Response(bytes, {
            status: 200,
            headers: {
              "Content-Type": "audio/mpeg",
              "Content-Length": String(bytes.length),
            },
          });
        }

        // For other URLs, use original fetch
        return originalFetch(input, init);
      };
    },
    {
      tracks,
      trackIds,
      metadata: { ...defaultMetadata, ...config.metadata },
      artwork: config.artwork ?? null,
      scanResult: config.scanResult,
      isLiked: config.isLiked ?? false,
      moveFileResult: config.moveFileResult ?? { success: true },
      trashResult: config.trashResult ?? { success: true },
      sourcePath,
      destinationPath,
    }
  );
}

export async function getTauriInvocations(
  page: Page
): Promise<Array<{ cmd: string; args: unknown }>> {
  return page.evaluate(() => {
    // @ts-expect-error - Window augmentation
    return window.__TAURI_INVOCATIONS__ || [];
  });
}

export async function getInvocationsByCommand(
  page: Page,
  command: string
): Promise<Array<{ cmd: string; args: unknown }>> {
  const invocations = await getTauriInvocations(page);
  return invocations.filter((inv) => inv.cmd === command);
}

export async function clearTauriInvocations(page: Page): Promise<void> {
  await page.evaluate(() => {
    // @ts-expect-error - Window augmentation
    window.__TAURI_INVOCATIONS__ = [];
  });
}

/**
 * Pre-populate localStorage with folder paths so the app shows folders selected
 * This bypasses the native dialog entirely
 */
export async function setupFolderPaths(
  page: Page,
  sourcePath: string,
  destinationPath?: string
): Promise<void> {
  await page.evaluate(
    ({ sourcePath, destinationPath, STORAGE_KEY }) => {
      // The app uses a single JSON object for folder history
      const history = {
        recentSources: [sourcePath],
        recentDestinations: destinationPath ? [destinationPath] : [],
        lastSource: sourcePath,
        lastDestination: destinationPath,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    },
    { sourcePath, destinationPath, STORAGE_KEY }
  );
}
