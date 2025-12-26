"use client";

import React from "react";

import { cn } from "@/lib/utils";

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}

export function TabButton({ active, onClick, icon, label }: TabButtonProps) {
  const testId = `${label.toLowerCase().replace(/\s+/g, "")}-tab`;
  return (
    <button
      onClick={onClick}
      role="tab"
      aria-selected={active}
      aria-controls={`${label.toLowerCase().replace(/\s+/g, "")}-panel`}
      id={testId}
      data-testid={testId}
      className={cn(
        "flex flex-1 items-center justify-center gap-2 border-b-[3px] px-4 py-4 text-sm font-semibold ring-theme-primary transition-all hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-inset",
        active
          ? "border-theme-primary text-theme-primary bg-theme-primary-8"
          : "border-transparent text-theme-muted"
      )}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
