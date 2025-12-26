"use client";

import { Trash2, User } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Profile } from "@/lib/store";
import { cn } from "@/lib/utils";

interface ProfileCardProps {
  profileData: Profile;
  isActive: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

export function ProfileCard({
  profileData,
  isActive,
  canDelete,
  onSelect,
  onDelete,
}: ProfileCardProps) {
  return (
    <div
      className={cn(
        "rounded-xl border p-4 transition-all",
        isActive ? "border-theme-primary bg-theme-primary-10" : "bg-white/[0.03] border-theme"
      )}
    >
      <div className="flex items-center justify-between">
        <button
          onClick={onSelect}
          className="flex flex-1 items-center gap-3 text-left focus:outline-none"
          aria-pressed={isActive}
        >
          <div
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-full",
              isActive ? "bg-theme-primary-solid" : "bg-white/10"
            )}
          >
            <User className={cn("h-5 w-5", isActive ? "text-black" : "text-theme-muted")} />
          </div>
          <div>
            <p className="font-medium text-theme">{profileData.name}</p>
            <p className="text-xs text-theme-muted">
              Created {new Date(profileData.createdAt).toLocaleDateString()}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1">
          {isActive && (
            <Badge className="mr-2 text-xs text-theme-primary bg-theme-primary-20">Active</Badge>
          )}
          {canDelete && (
            <button
              onClick={onDelete}
              className="rounded-lg p-2 text-theme-muted ring-red-500/50 transition-colors hover:bg-red-500/20 hover:text-red-400 focus:outline-none focus:ring-2"
              title="Delete profile"
              aria-label={`Delete ${profileData.name}`}
              data-testid={`delete-profile-button-${profileData.id}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
