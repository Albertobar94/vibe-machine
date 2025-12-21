import { cn } from "@/lib/utils";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "circular" | "text";
}

function Skeleton({ className, variant = "default", ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse bg-white/10",
        {
          "rounded-md": variant === "default",
          "rounded-full": variant === "circular",
          "rounded h-4": variant === "text",
        },
        className
      )}
      {...props}
    />
  );
}

function SkeletonText({ className, lines = 1, ...props }: SkeletonProps & { lines?: number }) {
  return (
    <div className={cn("space-y-2", className)} {...props}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="text"
          className={cn(
            "h-4",
            i === lines - 1 && lines > 1 ? "w-3/4" : "w-full"
          )}
        />
      ))}
    </div>
  );
}

function SkeletonCard({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-white/10 bg-white/5 p-4 space-y-3",
        className
      )}
      {...props}
    >
      <Skeleton className="h-48 w-full" />
      <SkeletonText lines={2} />
    </div>
  );
}

function SkeletonTrackDisplay({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center space-y-4 p-6",
        className
      )}
      {...props}
    >
      {/* Artwork skeleton */}
      <Skeleton className="w-64 h-64 rounded-lg" />
      {/* Track title */}
      <Skeleton className="h-6 w-48" />
      {/* Artist */}
      <Skeleton className="h-4 w-32" />
      {/* Album */}
      <Skeleton className="h-4 w-40" />
      {/* Progress bar */}
      <Skeleton className="h-2 w-full max-w-md rounded-full" />
    </div>
  );
}

function SkeletonMetadata({ className, ...props }: SkeletonProps) {
  return (
    <div className={cn("space-y-2", className)} {...props}>
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

export { Skeleton, SkeletonText, SkeletonCard, SkeletonTrackDisplay, SkeletonMetadata };
