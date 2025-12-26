"use client";

import React from "react";

import { cn } from "@/lib/utils";

interface StatBadgeProps {
  icon: React.ReactNode;
  value: number;
  label: string;
  variant: "success" | "danger" | "muted" | "warning";
}

export function StatBadge({ icon, value, label, variant }: StatBadgeProps) {
  const getVariantClasses = () => {
    switch (variant) {
      case "success":
        return "bg-theme-success/15 text-theme-success";
      case "danger":
        return "bg-theme-danger/15 text-theme-danger";
      case "warning":
        return "bg-orange-400/15 text-orange-400";
      default:
        return "bg-white/5 text-theme-muted";
    }
  };

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium",
        getVariantClasses()
      )}
      title={label}
    >
      {icon}
      <span>{value}</span>
    </div>
  );
}
