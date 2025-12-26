"use client";

import { Music2 } from "lucide-react";
import React from "react";

import { Badge } from "@/components/ui/badge";

interface MetadataBadgeProps {
  icon: React.ReactNode;
  value: string;
  accent?: boolean;
  large?: boolean;
}

export function MetadataBadge({ icon, value, accent = false, large = false }: MetadataBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={`flex items-center gap-2 ${large ? "px-4 py-2 text-base" : "px-3 py-1.5 text-sm"} font-medium ${
        accent
          ? "text-theme-primary bg-theme-primary-10 border-theme-primary-20"
          : "border-white/10 bg-white/5 text-white/50"
      }`}
    >
      <span className={accent ? "text-theme-primary" : "text-white/40"}>{icon}</span>
      <span className={large ? "font-bold" : ""}>{value}</span>
    </Badge>
  );
}

export function BitrateQualityBadge({ bitrate }: { bitrate: number }) {
  const getQualityInfo = (kbps: number) => {
    if (kbps >= 320) return { label: "HQ", description: "High Quality" };
    if (kbps >= 256) return { label: "Good", description: "Good Quality" };
    if (kbps >= 192) return { label: "OK", description: "Acceptable" };
    if (kbps >= 128) return { label: "Low", description: "Low Quality" };
    return { label: "Poor", description: "Poor Quality" };
  };

  const quality = getQualityInfo(bitrate);

  return (
    <Badge
      variant="outline"
      className="flex items-center gap-2 border-white/10 bg-white/5 px-3 py-1.5 text-sm font-medium text-white/50"
      title={`${quality.description} - ${bitrate} kbps`}
    >
      <Music2 className="h-3.5 w-3.5" />
      <span className="font-bold">{bitrate}</span>
      <span className="text-xs opacity-70">kbps</span>
      <span className="ml-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/60">
        {quality.label}
      </span>
    </Badge>
  );
}
