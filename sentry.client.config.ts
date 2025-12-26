import * as Sentry from "@sentry/nextjs";

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: SENTRY_DSN,

  // Only enable in production when DSN is set
  enabled: !!SENTRY_DSN && process.env.NODE_ENV === "production",

  // Performance Monitoring
  tracesSampleRate: 1.0, // Capture 100% of transactions in production

  // Session Replay (optional, can be enabled later)
  replaysSessionSampleRate: 0.1, // Sample 10% of sessions
  replaysOnErrorSampleRate: 1.0, // Sample 100% of sessions with errors

  // Debug mode for development
  debug: process.env.NODE_ENV === "development",

  // Environment
  environment: process.env.NODE_ENV,

  // Release tracking (set via CI/CD or build process)
  release: process.env.NEXT_PUBLIC_SENTRY_RELEASE || "vibe-machine@dev",

  // Filter out localhost errors
  beforeSend(event) {
    // Don't send events in development
    if (process.env.NODE_ENV === "development") {
      return null;
    }
    return event;
  },

  // Custom integrations
  integrations: [
    Sentry.browserTracingIntegration(),
    Sentry.replayIntegration({
      maskAllText: false,
      blockAllMedia: false,
    }),
  ],
});
