"use client";

import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Component, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
  featureName?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    this.setState({ errorInfo });

    // Log error to console in development
    if (process.env.NODE_ENV === "development") {
      console.error("Error caught by boundary:", error);
      console.error("Component stack:", errorInfo.componentStack);
    }
  }

  handleReset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
    this.props.onReset?.();
  };

  handleGoHome = (): void => {
    window.location.href = "/";
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <ErrorFallback
          error={this.state.error}
          errorInfo={this.state.errorInfo}
          featureName={this.props.featureName}
          onReset={this.handleReset}
          onGoHome={this.handleGoHome}
        />
      );
    }

    return this.props.children;
  }
}

interface ErrorFallbackProps {
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
  featureName?: string;
  onReset: () => void;
  onGoHome: () => void;
}

function ErrorFallback({ error, errorInfo, featureName, onReset, onGoHome }: ErrorFallbackProps) {
  const isDev = process.env.NODE_ENV === "development";

  return (
    <div className="flex min-h-[400px] items-center justify-center p-4">
      <Card className="w-full max-w-md border bg-theme-card backdrop-blur-xl border-theme">
        <CardContent className="p-6">
          {/* Icon */}
          <div className="mb-4 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
              <AlertTriangle className="h-8 w-8 text-red-500" />
            </div>
          </div>

          {/* Title */}
          <h2 className="mb-2 text-center text-xl font-bold text-theme">
            {featureName ? `${featureName} Error` : "Something went wrong"}
          </h2>

          {/* Message */}
          <p className="mb-4 text-center text-theme-muted">
            {featureName
              ? `The ${featureName} encountered an unexpected error.`
              : "An unexpected error occurred."}
          </p>

          {/* Error details in development */}
          {isDev && error && (
            <div className="mb-4 max-h-32 overflow-auto rounded-lg border border-white/10 bg-black/30 p-3 font-mono text-xs">
              <p className="mb-1 font-semibold text-red-400">{error.name}:</p>
              <p className="text-theme-muted">{error.message}</p>
              {errorInfo?.componentStack && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-theme-muted hover:text-theme">
                    Component Stack
                  </summary>
                  <pre className="mt-1 whitespace-pre-wrap text-[10px] text-theme-muted">
                    {errorInfo.componentStack}
                  </pre>
                </details>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <Button onClick={onReset} className="flex-1 text-black bg-theme-primary-solid">
              <RotateCcw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
            <Button
              onClick={onGoHome}
              variant="outline"
              className="flex-1 bg-white/[0.03] border-theme"
            >
              <Home className="mr-2 h-4 w-4" />
              Go Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Feature-specific error boundaries
export function PlayerErrorBoundary({ children }: { children: ReactNode }) {
  return <ErrorBoundary featureName="Player">{children}</ErrorBoundary>;
}

export function SessionErrorBoundary({ children }: { children: ReactNode }) {
  return <ErrorBoundary featureName="Session">{children}</ErrorBoundary>;
}

export function FileOperationsErrorBoundary({ children }: { children: ReactNode }) {
  return <ErrorBoundary featureName="File Operations">{children}</ErrorBoundary>;
}

export function SettingsErrorBoundary({ children }: { children: ReactNode }) {
  return <ErrorBoundary featureName="Settings">{children}</ErrorBoundary>;
}
