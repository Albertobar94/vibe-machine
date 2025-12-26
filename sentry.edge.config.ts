import * as Sentry from "@sentry/nextjs";

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: SENTRY_DSN,

  // Only enable in production when DSN is set
  enabled: !!SENTRY_DSN && process.env.NODE_ENV === "production",

  // Performance Monitoring
  tracesSampleRate: 1.0,

  // Debug mode for development
  debug: process.env.NODE_ENV === "development",

  // Environment
  environment: process.env.NODE_ENV,

  // Release tracking
  release: process.env.NEXT_PUBLIC_SENTRY_RELEASE || "vibe-machine@dev",
});
