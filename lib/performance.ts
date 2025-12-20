/**
 * Performance monitoring utilities for VibeMachine
 *
 * Target metrics:
 * - Folder scan: < 5 seconds for 10k files
 * - Track switch: < 100ms
 * - File operations: < 50ms (queued)
 */

const IS_DEV = process.env.NODE_ENV === "development";

interface PerformanceMark {
  name: string;
  startTime: number;
}

const activeMarks = new Map<string, PerformanceMark>();

/**
 * Start a performance measurement
 */
export function perfStart(name: string): void {
  if (!IS_DEV) return;

  activeMarks.set(name, {
    name,
    startTime: performance.now(),
  });

  performance.mark(`${name}-start`);
}

/**
 * End a performance measurement and log the result
 */
export function perfEnd(name: string): number {
  if (!IS_DEV) return 0;

  const mark = activeMarks.get(name);
  if (!mark) {
    console.warn(`[Perf] No start mark found for: ${name}`);
    return 0;
  }

  performance.mark(`${name}-end`);

  const duration = performance.now() - mark.startTime;
  activeMarks.delete(name);

  // Create a performance measure for DevTools
  try {
    performance.measure(name, `${name}-start`, `${name}-end`);
  } catch {
    // Ignore if marks don't exist
  }

  // Log with color coding based on thresholds
  const logStyle = getLogStyle(name, duration);
  console.log(
    `%c[Perf] ${name}: ${duration.toFixed(2)}ms`,
    logStyle
  );

  return duration;
}

/**
 * Measure an async operation
 */
export async function perfMeasure<T>(
  name: string,
  operation: () => Promise<T>
): Promise<T> {
  perfStart(name);
  try {
    const result = await operation();
    perfEnd(name);
    return result;
  } catch (error) {
    perfEnd(name);
    throw error;
  }
}

/**
 * Measure a sync operation
 */
export function perfMeasureSync<T>(
  name: string,
  operation: () => T
): T {
  perfStart(name);
  try {
    const result = operation();
    perfEnd(name);
    return result;
  } catch (error) {
    perfEnd(name);
    throw error;
  }
}

/**
 * Get appropriate log style based on operation and duration
 */
function getLogStyle(name: string, duration: number): string {
  // Define thresholds for different operations
  const thresholds: Record<string, { warn: number; error: number }> = {
    "folder-scan": { warn: 3000, error: 5000 },
    "track-switch": { warn: 100, error: 200 },
    "track-metadata": { warn: 50, error: 100 },
    "track-artwork": { warn: 100, error: 200 },
    "file-move": { warn: 50, error: 100 },
    "file-trash": { warn: 50, error: 100 },
    default: { warn: 100, error: 500 },
  };

  const threshold = thresholds[name] || thresholds.default;

  if (duration > threshold.error) {
    return "color: #ff4444; font-weight: bold";
  } else if (duration > threshold.warn) {
    return "color: #ffaa00";
  } else {
    return "color: #44ff44";
  }
}

/**
 * Get all recorded performance entries
 */
export function getPerformanceEntries(): PerformanceEntryList {
  return performance.getEntriesByType("measure");
}

/**
 * Clear all performance marks and measures
 */
export function clearPerformanceEntries(): void {
  performance.clearMarks();
  performance.clearMeasures();
  activeMarks.clear();
}

/**
 * Log a summary of recent performance metrics
 */
export function logPerformanceSummary(): void {
  if (!IS_DEV) return;

  const measures = performance.getEntriesByType("measure");
  if (measures.length === 0) {
    console.log("[Perf] No performance measures recorded");
    return;
  }

  console.group("[Perf] Performance Summary");

  // Group by operation type
  const grouped = new Map<string, number[]>();
  for (const measure of measures) {
    const durations = grouped.get(measure.name) || [];
    durations.push(measure.duration);
    grouped.set(measure.name, durations);
  }

  // Log stats for each operation
  for (const [name, durations] of grouped) {
    const avg = durations.reduce((a, b) => a + b, 0) / durations.length;
    const min = Math.min(...durations);
    const max = Math.max(...durations);

    console.log(
      `${name}: avg=${avg.toFixed(2)}ms, min=${min.toFixed(2)}ms, max=${max.toFixed(2)}ms, count=${durations.length}`
    );
  }

  console.groupEnd();
}
