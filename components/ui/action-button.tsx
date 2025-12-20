"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

const actionButtonVariants = cva(
  "relative flex items-center justify-center gap-2 rounded-2xl font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2",
  {
    variants: {
      variant: {
        primary: "bg-theme-primary-solid text-black shadow-theme-primary-md",
        success: "bg-theme-success-solid text-black",
        secondary: "bg-theme-secondary-solid text-white",
        danger: "bg-theme-danger-solid text-white",
        muted: "bg-white/10 text-white/80 border border-white/15",
        ghost: "bg-white/5 text-white/60 border border-white/10",
      },
      size: {
        sm: "h-14 w-16 text-[10px] flex-col gap-1",
        md: "h-16 w-20 text-xs flex-col gap-1.5",
        lg: "h-18 w-24 sm:h-20 sm:w-28 text-xs sm:text-sm flex-col gap-1.5",
        xl: "h-20 w-28 sm:h-24 sm:w-32 text-sm flex-col gap-1.5",
        compact: "px-4 py-2 text-sm gap-2",
        compactPrimary: "px-5 py-2.5 text-sm gap-2 font-semibold",
      },
      featured: {
        true: "ring-2 ring-white/20",
        false: "",
      },
    },
    compoundVariants: [
      {
        variant: "primary",
        featured: true,
        className: "shadow-theme-primary-featured",
      },
    ],
    defaultVariants: {
      variant: "primary",
      size: "md",
      featured: false,
    },
  }
);

export interface ActionButtonProps
  extends Omit<HTMLMotionProps<"button">, "children">,
    VariantProps<typeof actionButtonVariants> {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  showLabel?: boolean;
}

const ActionButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
  (
    {
      className,
      variant,
      size,
      featured,
      icon,
      label,
      shortcut,
      showLabel = true,
      disabled,
      ...props
    },
    ref
  ) => {
    const isCompact = size === "compact" || size === "compactPrimary";

    return (
      <motion.button
        ref={ref}
        whileHover={disabled ? undefined : { scale: 1.08, y: -2 }}
        whileTap={disabled ? undefined : { scale: 0.95 }}
        className={cn(actionButtonVariants({ variant, size, featured, className }))}
        disabled={disabled}
        aria-label={shortcut ? `${label} (${shortcut})` : label}
        {...props}
      >
        {icon}
        {showLabel && <span className={isCompact ? "" : "font-semibold"}>{label}</span>}
        {shortcut && (
          <kbd
            className={cn(
              "font-mono font-bold bg-black/80 text-white/80",
              isCompact
                ? "ml-1 px-1.5 py-0.5 rounded text-[10px]"
                : "absolute -top-2 -right-1 px-2 py-0.5 rounded-md text-[10px]",
              variant === "primary" && isCompact && "bg-black/20 text-white/90"
            )}
            aria-hidden="true"
          >
            {shortcut}
          </kbd>
        )}

        {/* Featured glow effect */}
        {featured && variant === "primary" && (
          <motion.div
            className="absolute inset-0 rounded-2xl pointer-events-none bg-radial-glow-primary"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        )}
      </motion.button>
    );
  }
);

ActionButton.displayName = "ActionButton";

export { ActionButton, actionButtonVariants };
