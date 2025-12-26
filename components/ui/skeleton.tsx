import React from "react";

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
          "h-4 rounded": variant === "text",
        },
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
