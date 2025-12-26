"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, FolderEdit, Palette, Play, Plus, Settings, Sparkles, User, X } from "lucide-react";
import React from "react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import { themes } from "@/lib/themes";

import { AnimationSettingsPanel } from "./animation-settings-panel";
import { EditFolderSettingsPanel } from "./edit-folder-settings-panel";
import { ProfileCard } from "./profile-card";
import { SmartPlaySettingsPanel } from "./smart-play-settings-panel";
import { TabButton } from "./tab-button";
import { ThemeCard } from "./theme-card";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const {
    theme,
    profile,
    profiles,
    setTheme,
    setProfile,
    addProfile,
    deleteProfile,
    updateSmartPlaySettings,
    updateEditFolderSettings,
    updateAnimationSettings,
  } = useApp();
  const [activeTab, setActiveTab] = useState<
    "themes" | "profiles" | "smartplay" | "editfolder" | "animations"
  >("themes");
  const [newProfileName, setNewProfileName] = useState("");
  const [showNewProfileInput, setShowNewProfileInput] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const handleCreateProfile = () => {
    if (!newProfileName.trim()) return;

    const newProfile = addProfile(newProfileName.trim());
    setProfile(newProfile.id);
    setNewProfileName("");
    setShowNewProfileInput(false);
  };

  const handleDeleteProfile = (profileId: string) => {
    if (profiles.length <= 1) return;
    deleteProfile(profileId);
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

  // Focus trap and initial focus
  useEffect(() => {
    if (isOpen && closeButtonRef.current) {
      closeButtonRef.current.focus();
    }
  }, [isOpen]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop with blur and dim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-50 backdrop-modal"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <div
            className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
          >
            {/* Modal */}
            <motion.div
              ref={modalRef}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4, bounce: 0.2 }}
              className="pointer-events-auto relative flex h-[650px] max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border bg-theme border-theme"
              data-testid="settings-dialog"
            >
              {/* Header */}
              <header className="flex flex-shrink-0 items-center justify-between border-b p-5 border-theme">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-theme-primary-15">
                    <Settings className="h-5 w-5 text-theme-primary" />
                  </div>
                  <h2 id="settings-title" className="text-xl font-bold text-theme">
                    Settings
                  </h2>
                </div>
                <button
                  ref={closeButtonRef}
                  onClick={onClose}
                  className="rounded-lg p-2 ring-theme-primary transition-colors hover:bg-white/10 focus:outline-none focus:ring-2"
                  aria-label="Close settings"
                >
                  <X className="h-5 w-5 text-theme-muted" />
                </button>
              </header>

              {/* Tabs */}
              <nav
                className="flex flex-shrink-0 border-b border-theme"
                role="tablist"
                aria-label="Settings sections"
              >
                <TabButton
                  active={activeTab === "themes"}
                  onClick={() => setActiveTab("themes")}
                  icon={<Palette className="h-4 w-4" />}
                  label="Themes"
                />
                <TabButton
                  active={activeTab === "profiles"}
                  onClick={() => setActiveTab("profiles")}
                  icon={<User className="h-4 w-4" />}
                  label="Profiles"
                />
                <TabButton
                  active={activeTab === "smartplay"}
                  onClick={() => setActiveTab("smartplay")}
                  icon={<Play className="h-4 w-4" />}
                  label="Smart Play"
                />
                <TabButton
                  active={activeTab === "editfolder"}
                  onClick={() => setActiveTab("editfolder")}
                  icon={<FolderEdit className="h-4 w-4" />}
                  label="Edit Folder"
                />
                <TabButton
                  active={activeTab === "animations"}
                  onClick={() => setActiveTab("animations")}
                  icon={<Sparkles className="h-4 w-4" />}
                  label="Animations"
                />
              </nav>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {activeTab === "themes" && (
                  <div
                    className="space-y-4"
                    role="tabpanel"
                    id="themes-panel"
                    aria-labelledby="themes-tab"
                  >
                    <div>
                      <h3 className="mb-2 text-lg font-bold text-theme-primary">Visual Themes</h3>
                      <p className="text-sm text-theme-muted">
                        Choose a theme that matches your vibe and enhances your music curation
                        experience
                      </p>
                    </div>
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
                  <div
                    className="space-y-4"
                    role="tabpanel"
                    id="profiles-panel"
                    aria-labelledby="profiles-tab"
                  >
                    <div>
                      <h3 className="mb-2 text-lg font-bold text-theme-primary">User Profiles</h3>
                      <p className="text-sm text-theme-muted">
                        Create and manage profiles with individual themes, Smart Play settings, and
                        listening histories
                      </p>
                    </div>

                    {/* Profile List */}
                    <div className="space-y-2">
                      {profiles.map((p) => (
                        <ProfileCard
                          key={p.id}
                          profileData={p}
                          isActive={profile.id === p.id}
                          canDelete={profiles.length > 1 && p.id !== "default"}
                          onSelect={() => setProfile(p.id)}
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
                          className="flex-1 rounded-xl border bg-white/5 px-4 py-3 ring-theme-primary text-theme border-theme placeholder:text-theme-muted focus:outline-none focus:ring-2"
                          autoFocus
                          aria-label="New profile name"
                          data-testid="profile-name-input"
                        />
                        <Button
                          onClick={handleCreateProfile}
                          className="px-4 text-black bg-theme-primary-solid"
                          aria-label="Create profile"
                        >
                          <Check className="h-5 w-5" />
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
                          <X className="h-5 w-5" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        onClick={() => setShowNewProfileInput(true)}
                        variant="outline"
                        className="w-full border-dashed py-6 text-theme-muted border-theme hover:bg-white/5 hover:text-theme"
                        data-testid="create-profile-button"
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Create New Profile
                      </Button>
                    )}
                  </div>
                )}

                {activeTab === "smartplay" && (
                  <div role="tabpanel" id="smartplay-panel" aria-labelledby="smartplay-tab">
                    <SmartPlaySettingsPanel
                      settings={
                        profile.smartPlay || {
                          enabled: true,
                          duration: 8,
                          timestamps: [45, 90, 180, 270], // 00:45, 01:30, 03:00, 04:30
                        }
                      }
                      onUpdate={updateSmartPlaySettings}
                    />
                  </div>
                )}

                {activeTab === "editfolder" && (
                  <div role="tabpanel" id="editfolder-panel" aria-labelledby="editfolder-tab">
                    <EditFolderSettingsPanel
                      settings={profile.editFolder || { enabled: false, folderPath: "" }}
                      onUpdate={updateEditFolderSettings}
                    />
                  </div>
                )}

                {activeTab === "animations" && (
                  <div role="tabpanel" id="animations-panel" aria-labelledby="animations-tab">
                    <AnimationSettingsPanel
                      settings={profile.animations || { enabled: true, reducedMotion: false }}
                      onUpdate={updateAnimationSettings}
                    />
                  </div>
                )}
              </div>

              {/* Footer */}
              <footer className="flex-shrink-0 border-t p-4 text-center border-theme">
                <p className="text-xs text-theme-muted">
                  Active: <span className="text-theme-secondary">{profile.name}</span> • Theme:{" "}
                  <span className="text-theme-secondary">{theme.name}</span>
                </p>
              </footer>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

// Re-export sub-components
export { AnimationSettingsPanel } from "./animation-settings-panel";
export { EditFolderSettingsPanel } from "./edit-folder-settings-panel";
export { ProfileCard } from "./profile-card";
export { SmartPlaySettingsPanel } from "./smart-play-settings-panel";
export { TabButton } from "./tab-button";
export { ThemeCard } from "./theme-card";
