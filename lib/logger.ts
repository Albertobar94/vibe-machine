/**
 * Structured logging system using pino
 *
 * Features:
 * - Debug mode toggle (localStorage, URL param, or environment variable)
 * - Structured JSON logs with pino
 * - Performance timing helpers
 * - Browser-compatible with pretty printing in dev
 */

import pino from "pino";

// Check if we're in a browser environment
const isBrowser = typeof window !== "undefined";

// Debug mode: enabled via localStorage, URL param, or env var
function isDebugMode(): boolean {
  if (!isBrowser) return process.env.NODE_ENV === "development" || process.env.VIBE_DEBUG === "1";

  // Check URL param first (for quick toggling)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has("debug")) return true;

  // Check localStorage
  const stored = localStorage.getItem("vibe_debug");
  if (stored === "true") return true;

  // Default to dev mode
  return process.env.NODE_ENV === "development";
}

// Log categories matching existing prefixes (lowercase for cleaner API)
type LogCategory =
  | "session"
  | "track"
  | "player"
  | "cache"
  | "ipc"
  | "decision"
  | "prefetch"
  | "asset"
  | "smartplay"
  | "fileops"
  | "perf"
  | "audio"
  | "init"
  | "storage"
  | "settings"
  | "history";

// Create pino logger with browser-compatible configuration
const createLogger = () => {
  const level = isDebugMode() ? "debug" : "info";

  if (isBrowser) {
    // Browser configuration - use pino's browser transport
    return pino({
      level,
      browser: {
        asObject: false,
        serialize: true,
        transmit: {
          level: "error",
          send: (level, logEvent) => {
            // Could send to Sentry or other services here
            console.log("[PINO TRANSMIT]", level, logEvent);
          },
        },
      },
      formatters: {
        level: (label) => ({ level: label }),
      },
    });
  } else {
    // Node.js configuration with pretty printing in development
    return pino({
      level,
      transport:
        process.env.NODE_ENV === "development"
          ? {
              target: "pino-pretty",
              options: {
                colorize: true,
                translateTime: "HH:MM:ss",
                ignore: "pid,hostname",
              },
            }
          : undefined,
    });
  }
};

// Create the base pino logger
const pinoLogger = createLogger();

// Structured log entry for buffer
interface LogEntry {
  timestamp: string;
  level: string;
  category: LogCategory;
  message: string;
  data?: Record<string, unknown>;
  duration?: number;
}

// In-memory log buffer for export/debugging
const logBuffer: LogEntry[] = [];
const MAX_BUFFER_SIZE = 1000;

function addToBuffer(entry: LogEntry) {
  logBuffer.push(entry);
  if (logBuffer.length > MAX_BUFFER_SIZE) {
    logBuffer.shift();
  }
}

// Performance timer helper
class PerfTimer {
  private start: number;
  private category: LogCategory;
  private operation: string;

  constructor(category: LogCategory, operation: string) {
    this.start = performance.now();
    this.category = category;
    this.operation = operation;
  }

  end(additionalData?: Record<string, unknown>) {
    const duration = performance.now() - this.start;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "info",
      category: this.category,
      message: this.operation,
      data: additionalData,
      duration,
    };
    addToBuffer(entry);

    pinoLogger.info(
      { category: this.category, duration_ms: duration.toFixed(1), ...additionalData },
      this.operation
    );

    return duration;
  }
}

// Logger API
export const logger = {
  // Check/toggle debug mode
  isDebug: isDebugMode,

  enableDebug: () => {
    if (isBrowser) {
      localStorage.setItem("vibe_debug", "true");
      console.log("Debug mode enabled. Refresh to see all logs.");
    }
  },

  disableDebug: () => {
    if (isBrowser) {
      localStorage.removeItem("vibe_debug");
      console.log("Debug mode disabled.");
    }
  },

  // Log methods by level
  debug: (category: LogCategory, message: string, data?: Record<string, unknown>) => {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "debug",
      category,
      message,
      data,
    };
    addToBuffer(entry);
    pinoLogger.debug({ category, ...data }, message);
  },

  info: (category: LogCategory, message: string, data?: Record<string, unknown>) => {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "info",
      category,
      message,
      data,
    };
    addToBuffer(entry);
    pinoLogger.info({ category, ...data }, message);
  },

  warn: (category: LogCategory, message: string, data?: Record<string, unknown>) => {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "warn",
      category,
      message,
      data,
    };
    addToBuffer(entry);
    pinoLogger.warn({ category, ...data }, message);
  },

  error: (category: LogCategory, message: string, data?: Record<string, unknown>) => {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "error",
      category,
      message,
      data,
    };
    addToBuffer(entry);
    pinoLogger.error({ category, ...data }, message);
  },

  // Performance logging
  perf: (
    category: LogCategory,
    message: string,
    duration: number,
    data?: Record<string, unknown>
  ) => {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: "info",
      category,
      message,
      data,
      duration,
    };
    addToBuffer(entry);
    pinoLogger.info({ category, duration_ms: duration.toFixed(1), ...data }, message);
  },

  // Start a timer that can be ended later
  startTimer: (category: LogCategory, operation: string) => new PerfTimer(category, operation),

  // Get log buffer for export/debugging
  getBuffer: () => [...logBuffer],

  // Clear log buffer
  clearBuffer: () => {
    logBuffer.length = 0;
  },

  // Export logs as JSON
  exportLogs: () => {
    const json = JSON.stringify(logBuffer, null, 2);
    if (isBrowser) {
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vibe-machine-logs-${new Date().toISOString()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
    return json;
  },

  // Section separators for clarity (debug only)
  section: (category: LogCategory, title: string) => {
    if (!isDebugMode()) return;
    pinoLogger.info({ category }, `========== ${title} ==========`);
  },

  // Access to raw pino logger for advanced usage
  pino: pinoLogger,
};

// Expose to window for debugging in console
if (isBrowser) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).vibeLogger = logger;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).enableDebug = logger.enableDebug;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).disableDebug = logger.disableDebug;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).exportLogs = logger.exportLogs;
}

export default logger;
