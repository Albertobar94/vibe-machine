"use client";

import { Component, type ReactNode } from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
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

function ErrorFallback({
  error,
  errorInfo,
  featureName,
  onReset,
  onGoHome,
}: ErrorFallbackProps) {
  const isDev = process.env.NODE_ENV === "development";

  return (
    <div className="min-h-[400px] flex items-center justify-center p-4">
      <Card
        className="max-w-md w-full backdrop-blur-xl border"
        style={{
          backgroundColor: "var(--theme-bg-card)",
          borderColor: "var(--theme-border)",
        }}
      >
        <CardContent className="p-6">
          {/* Icon */}
          <div className="flex justify-center mb-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ backgroundColor: "rgba(239, 68, 68, 0.1)" }}
            >
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-xl font-bold text-center text-theme mb-2">
            {featureName ? `${featureName} Error` : "Something went wrong"}
          </h2>

          {/* Message */}
          <p className="text-center text-theme-muted mb-4">
            {featureName
              ? `The ${featureName} encountered an unexpected error.`
              : "An unexpected error occurred."}
          </p>

          {/* Error details in development */}
          {isDev && error && (
            <div
              className="mb-4 p-3 rounded-lg text-xs font-mono overflow-auto max-h-32"
              style={{
                backgroundColor: "rgba(0, 0, 0, 0.3)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
              }}
            >
              <p className="text-red-400 font-semibold mb-1">{error.name}:</p>
              <p className="text-theme-muted">{error.message}</p>
              {errorInfo?.componentStack && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-theme-muted hover:text-theme">
                    Component Stack
                  </summary>
                  <pre className="mt-1 text-[10px] text-theme-muted whitespace-pre-wrap">
                    {errorInfo.componentStack}
                  </pre>
                </details>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              onClick={onReset}
              className="flex-1"
              style={{
                backgroundColor: "var(--theme-primary)",
                color: "#000",
              }}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
            <Button
              onClick={onGoHome}
              variant="outline"
              className="flex-1"
              style={{
                borderColor: "var(--theme-border)",
                backgroundColor: "rgba(255, 255, 255, 0.03)",
              }}
            >
              <Home className="w-4 h-4 mr-2" />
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
  return (
    <ErrorBoundary featureName="Player">
      {children}
    </ErrorBoundary>
  );
}

export function SessionErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary featureName="Session">
      {children}
    </ErrorBoundary>
  );
}

export function FileOperationsErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary featureName="File Operations">
      {children}
    </ErrorBoundary>
  );
}

export function SettingsErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary featureName="Settings">
      {children}
    </ErrorBoundary>
  );
}
