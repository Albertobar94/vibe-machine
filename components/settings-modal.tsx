"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X, Palette, User, Plus, Trash2, Check, Settings, History } from "lucide-react";
import { useApp } from "@/lib/store";
import { themes, Theme } from "@/lib/themes";
import {
  getProfileSettings,
  createProfile,
  addProfile,
  deleteProfile,
  Profile,
} from "@/lib/profiles";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { theme, profile, setTheme, setProfile } = useApp();
  const [activeTab, setActiveTab] = useState<"themes" | "profiles">("themes");
  const [newProfileName, setNewProfileName] = useState("");
  const [showNewProfileInput, setShowNewProfileInput] = useState(false);
  const [settings, setSettings] = useState(getProfileSettings());

  // Refresh settings when modal opens
  useEffect(() => {
    if (isOpen) {
      setSettings(getProfileSettings());
    }
  }, [isOpen]);

  const handleCreateProfile = () => {
    if (!newProfileName.trim()) return;

    const newProfile = createProfile(newProfileName.trim(), theme.id);
    addProfile(newProfile);
    setProfile(newProfile.id);
    setNewProfileName("");
    setShowNewProfileInput(false);
    setSettings(getProfileSettings());
  };

  const handleDeleteProfile = (profileId: string) => {
    if (settings.profiles.length <= 1) return;
    deleteProfile(profileId);

    if (profileId === profile.id) {
      const newSettings = getProfileSettings();
      setProfile(newSettings.activeProfileId);
    }
    setSettings(getProfileSettings());
  };

  const handleSelectProfile = (profileId: string) => {
    setProfile(profileId);
    setSettings(getProfileSettings());
  };

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", duration: 0.4 }}
            className="relative w-full max-w-md max-h-[85vh] rounded-2xl overflow-hidden shadow-2xl"
            style={{ backgroundColor: "var(--theme-bg-card)" }}
          >
            {/* Header */}
            <header
              className="flex items-center justify-between p-5 border-b"
              style={{ borderColor: "var(--theme-border)" }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: "rgba(var(--theme-primary-rgb), 0.15)" }}
                >
                  <Settings className="w-5 h-5" style={{ color: "var(--theme-primary)" }} />
                </div>
                <h2 id="settings-title" className="text-xl font-bold text-theme">
                  Settings
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-white/20"
                aria-label="Close settings"
              >
                <X className="w-5 h-5 text-theme-muted" />
              </button>
            </header>

            {/* Tabs */}
            <nav
              className="flex border-b"
              style={{ borderColor: "var(--theme-border)" }}
              role="tablist"
              aria-label="Settings sections"
            >
              <TabButton
                active={activeTab === "themes"}
                onClick={() => setActiveTab("themes")}
                icon={<Palette className="w-4 h-4" />}
                label="Themes"
              />
              <TabButton
                active={activeTab === "profiles"}
                onClick={() => setActiveTab("profiles")}
                icon={<User className="w-4 h-4" />}
                label="Profiles"
              />
            </nav>

            {/* Content */}
            <div className="overflow-y-auto p-5" style={{ maxHeight: "calc(85vh - 180px)" }}>
              {activeTab === "themes" && (
                <div className="space-y-3" role="tabpanel" aria-labelledby="themes-tab">
                  <p className="text-sm text-theme-muted mb-4">Choose your visual style</p>
                  {themes.map((t) => (
                    <ThemeCard
                      key={t.id}
                      themeOption={t}
                      isActive={theme.id === t.id}
                      onClick={() => setTheme(t.id)}
                    />
                  ))}
                </div>
              )}

              {activeTab === "profiles" && (
                <div className="space-y-4" role="tabpanel" aria-labelledby="profiles-tab">
                  <p className="text-sm text-theme-muted mb-4">
                    Profiles keep separate listening histories
                  </p>

                  {/* Profile List */}
                  <div className="space-y-2">
                    {settings.profiles.map((p) => (
                      <ProfileCard
                        key={p.id}
                        profile={p}
                        isActive={profile.id === p.id}
                        canDelete={settings.profiles.length > 1}
                        onSelect={() => handleSelectProfile(p.id)}
                        onDelete={() => handleDeleteProfile(p.id)}
                      />
                    ))}
                  </div>

                  {/* New Profile */}
                  {showNewProfileInput ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newProfileName}
                        onChange={(e) => setNewProfileName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleCreateProfile()}
                        placeholder="Profile name..."
                        className="flex-1 px-4 py-3 rounded-xl bg-white/5 border text-theme placeholder:text-theme-muted focus:outline-none focus:ring-2"
                        style={
                          {
                            borderColor: "var(--theme-border)",
                            "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
                          } as React.CSSProperties
                        }
                        autoFocus
                        aria-label="New profile name"
                      />
                      <Button
                        onClick={handleCreateProfile}
                        className="px-4 bg-theme-primary text-black hover:opacity-90"
                        aria-label="Create profile"
                      >
                        <Check className="w-5 h-5" />
                      </Button>
                      <Button
                        onClick={() => {
                          setShowNewProfileInput(false);
                          setNewProfileName("");
                        }}
                        variant="ghost"
                        className="px-4"
                        aria-label="Cancel"
                      >
                        <X className="w-5 h-5" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={() => setShowNewProfileInput(true)}
                      variant="outline"
                      className="w-full py-6 border-dashed text-theme-muted hover:text-theme hover:bg-white/5"
                      style={{ borderColor: "var(--theme-border)" }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create New Profile
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <footer
              className="p-4 border-t text-center"
              style={{ borderColor: "var(--theme-border)" }}
            >
              <p className="text-xs text-theme-muted">
                Active: <span className="text-theme-secondary">{profile.name}</span> • Theme:{" "}
                <span className="text-theme-secondary">{theme.name}</span>
              </p>
            </footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      role="tab"
      aria-selected={active}
      id={`${label.toLowerCase()}-tab`}
      className="flex-1 flex items-center justify-center gap-2 px-4 py-4 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-inset"
      style={
        {
          color: active ? "var(--theme-text)" : "var(--theme-text-muted)",
          borderBottom: active ? `2px solid var(--theme-primary)` : "2px solid transparent",
          "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)",
        } as React.CSSProperties
      }
    >
      {icon}
      {label}
    </button>
  );
}

function ThemeCard({
  themeOption,
  isActive,
  onClick,
}: {
  themeOption: Theme;
  isActive: boolean;
  onClick: () => void;
}) {
  const c = themeOption.colors;

  return (
    <button
      onClick={onClick}
      className="w-full p-4 rounded-xl border text-left transition-all hover:scale-[1.02] focus:outline-none focus:ring-2"
      style={
        {
          borderColor: isActive ? c.primary : "var(--theme-border)",
          backgroundColor: isActive ? `rgba(${c.primaryRgb}, 0.1)` : "rgba(255,255,255,0.03)",
          "--tw-ring-color": `rgba(${c.primaryRgb}, 0.5)`,
        } as React.CSSProperties
      }
      aria-pressed={isActive}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="font-semibold text-theme">{themeOption.name}</span>
        {isActive && (
          <Badge
            className="text-xs font-semibold"
            style={{ backgroundColor: c.primary, color: "#000" }}
          >
            Active
          </Badge>
        )}
      </div>
      <div className="flex gap-2">
        <div
          className="w-8 h-8 rounded-lg"
          style={{ backgroundColor: c.primary }}
          aria-hidden="true"
        />
        <div
          className="w-8 h-8 rounded-lg"
          style={{ backgroundColor: c.success }}
          aria-hidden="true"
        />
        <div
          className="w-8 h-8 rounded-lg"
          style={{ backgroundColor: c.danger }}
          aria-hidden="true"
        />
        <div
          className="w-8 h-8 rounded-lg"
          style={{ backgroundColor: c.secondary }}
          aria-hidden="true"
        />
      </div>
    </button>
  );
}

function ProfileCard({
  profile,
  isActive,
  canDelete,
  onSelect,
  onDelete,
}: {
  profile: Profile;
  isActive: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className="p-4 rounded-xl border transition-all"
      style={{
        borderColor: isActive ? "var(--theme-primary)" : "var(--theme-border)",
        backgroundColor: isActive
          ? "rgba(var(--theme-primary-rgb), 0.1)"
          : "rgba(255,255,255,0.03)",
      }}
    >
      <div className="flex items-center justify-between">
        <button
          onClick={onSelect}
          className="flex items-center gap-3 flex-1 text-left focus:outline-none"
          aria-pressed={isActive}
        >
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{
              backgroundColor: isActive ? "var(--theme-primary)" : "rgba(255,255,255,0.1)",
            }}
          >
            <User
              className="w-5 h-5"
              style={{ color: isActive ? "#000" : "var(--theme-text-muted)" }}
            />
          </div>
          <div>
            <p className="font-medium text-theme">{profile.name}</p>
            <p className="text-xs text-theme-muted">
              Created {new Date(profile.createdAt).toLocaleDateString()}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1">
          {isActive && (
            <Badge
              className="text-xs mr-2"
              style={{
                backgroundColor: "rgba(var(--theme-primary-rgb), 0.2)",
                color: "var(--theme-primary)",
              }}
            >
              Active
            </Badge>
          )}
          <button
            onClick={() => console.log("Clear history for:", profile.id)}
            className="p-2 rounded-lg hover:bg-white/10 text-theme-muted hover:text-theme transition-colors focus:outline-none focus:ring-2"
            style={
              { "--tw-ring-color": "rgba(var(--theme-primary-rgb), 0.5)" } as React.CSSProperties
            }
            title="Clear history"
            aria-label={`Clear history for ${profile.name}`}
          >
            <History className="w-4 h-4" />
          </button>
          {canDelete && (
            <button
              onClick={onDelete}
              className="p-2 rounded-lg hover:bg-red-500/20 text-theme-muted hover:text-red-400 transition-colors focus:outline-none focus:ring-2"
              style={{ "--tw-ring-color": "rgba(239, 68, 68, 0.5)" } as React.CSSProperties}
              title="Delete profile"
              aria-label={`Delete ${profile.name}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
