"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  X,
  Palette,
  User,
  Plus,
  Trash2,
  Check,
  Settings,
  Play,
  FolderEdit,
  Sparkles,
} from "lucide-react";
import { useApp, Profile, SmartPlaySettings, AnimationSettings } from "@/lib/store";
import { themes, Theme } from "@/lib/themes";
import { cn } from "@/lib/utils";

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
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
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
              className="relative w-full max-w-3xl h-[650px] max-h-[90vh] rounded-2xl overflow-hidden flex flex-col pointer-events-auto bg-theme border border-theme"
            >
              {/* Header */}
              <header className="flex items-center justify-between p-5 border-b border-theme flex-shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-theme-primary-15">
                    <Settings className="w-5 h-5 text-theme-primary" />
                  </div>
                  <h2 id="settings-title" className="text-xl font-bold text-theme">
                    Settings
                  </h2>
                </div>
                <button
                  ref={closeButtonRef}
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 ring-theme-primary"
                  aria-label="Close settings"
                >
                  <X className="w-5 h-5 text-theme-muted" />
                </button>
              </header>

              {/* Tabs */}
              <nav
                className="flex border-b border-theme flex-shrink-0"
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
                <TabButton
                  active={activeTab === "smartplay"}
                  onClick={() => setActiveTab("smartplay")}
                  icon={<Play className="w-4 h-4" />}
                  label="Smart Play"
                />
                <TabButton
                  active={activeTab === "editfolder"}
                  onClick={() => setActiveTab("editfolder")}
                  icon={<FolderEdit className="w-4 h-4" />}
                  label="Edit Folder"
                />
                <TabButton
                  active={activeTab === "animations"}
                  onClick={() => setActiveTab("animations")}
                  icon={<Sparkles className="w-4 h-4" />}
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
                      <h3 className="text-lg font-bold mb-2 text-theme-primary">Visual Themes</h3>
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
                      <h3 className="text-lg font-bold mb-2 text-theme-primary">User Profiles</h3>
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
                          className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-theme text-theme placeholder:text-theme-muted focus:outline-none focus:ring-2 ring-theme-primary"
                          autoFocus
                          aria-label="New profile name"
                        />
                        <Button
                          onClick={handleCreateProfile}
                          className="px-4 bg-theme-primary-solid text-black"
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
                        className="w-full py-6 border-dashed border-theme text-theme-muted hover:text-theme hover:bg-white/5"
                      >
                        <Plus className="w-4 h-4 mr-2" />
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
              <footer className="p-4 border-t border-theme text-center flex-shrink-0">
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
      aria-controls={`${label.toLowerCase().replace(/\s+/g, "")}-panel`}
      id={`${label.toLowerCase().replace(/\s+/g, "")}-tab`}
      className={cn(
        "flex-1 flex items-center justify-center gap-2 px-4 py-4 text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-inset ring-theme-primary hover:bg-white/5 border-b-[3px]",
        active
          ? "text-theme-primary border-theme-primary bg-theme-primary-8"
          : "text-theme-muted border-transparent"
      )}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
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
      className="w-full p-4 rounded-xl border text-left focus:outline-none focus:ring-2"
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
        <div>
          <span className="font-semibold text-theme">{themeOption.name}</span>
          <p className="text-xs text-theme-muted">{themeOption.description}</p>
        </div>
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
          className="w-8 h-8 rounded-lg border border-white/10"
          style={{ backgroundColor: c.primary }}
          aria-hidden="true"
        />
        <div
          className="w-8 h-8 rounded-lg border border-white/10"
          style={{ backgroundColor: c.success }}
          aria-hidden="true"
        />
        <div
          className="w-8 h-8 rounded-lg border border-white/10"
          style={{ backgroundColor: c.danger }}
          aria-hidden="true"
        />
        <div
          className="w-8 h-8 rounded-lg border border-white/10"
          style={{ backgroundColor: c.secondary }}
          aria-hidden="true"
        />
      </div>
    </button>
  );
}

function ProfileCard({
  profileData,
  isActive,
  canDelete,
  onSelect,
  onDelete,
}: {
  profileData: Profile;
  isActive: boolean;
  canDelete: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  return (
    <div
      className={cn(
        "p-4 rounded-xl border transition-all",
        isActive ? "border-theme-primary bg-theme-primary-10" : "border-theme bg-white/[0.03]"
      )}
    >
      <div className="flex items-center justify-between">
        <button
          onClick={onSelect}
          className="flex items-center gap-3 flex-1 text-left focus:outline-none"
          aria-pressed={isActive}
        >
          <div
            className={cn(
              "w-10 h-10 rounded-full flex items-center justify-center",
              isActive ? "bg-theme-primary-solid" : "bg-white/10"
            )}
          >
            <User className={cn("w-5 h-5", isActive ? "text-black" : "text-theme-muted")} />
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
            <Badge className="text-xs mr-2 bg-theme-primary-20 text-theme-primary">Active</Badge>
          )}
          {canDelete && (
            <button
              onClick={onDelete}
              className="p-2 rounded-lg hover:bg-red-500/20 text-theme-muted hover:text-red-400 transition-colors focus:outline-none focus:ring-2 ring-red-500/50"
              title="Delete profile"
              aria-label={`Delete ${profileData.name}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface SmartPlaySettingsPanelProps {
  settings: SmartPlaySettings;
  onUpdate: (settings: SmartPlaySettings) => void;
}

function SmartPlaySettingsPanel({ settings, onUpdate }: SmartPlaySettingsPanelProps) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [duration, setDuration] = useState(settings.duration);
  const [timestamps, setTimestamps] = useState(settings.timestamps);
  const [editingValues, setEditingValues] = useState<string[]>([]);

  // Initialize editing values from timestamps
  useEffect(() => {
    setEditingValues(timestamps.map((t) => formatTimeForInput(t)));
  }, [timestamps]);

  // Auto-save when settings change
  const saveSettings = useCallback(
    (newEnabled: boolean, newDuration: number, newTimestamps: number[]) => {
      onUpdate({ enabled: newEnabled, duration: newDuration, timestamps: newTimestamps });
    },
    [onUpdate]
  );

  const handleEnabledChange = (value: boolean) => {
    setEnabled(value);
    saveSettings(value, duration, timestamps);
  };

  const handleDurationChange = (value: number) => {
    setDuration(value);
    saveSettings(enabled, value, timestamps);
  };

  const handleTimestampsChange = (newTimestamps: number[]) => {
    setTimestamps(newTimestamps);
    saveSettings(enabled, duration, newTimestamps);
  };

  // Format seconds to MM:SS for display/input
  const formatTimeForInput = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Parse MM:SS or M:SS to seconds
  const parseTimeToSeconds = (timeStr: string): number | null => {
    const trimmed = timeStr.trim();

    // Accept formats: MM:SS, M:SS, or just numbers
    const match = trimmed.match(/^(\d+):(\d{2})$/);
    if (match) {
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      if (secs < 60) {
        return mins * 60 + secs;
      }
    }

    // If it's just a number, treat as seconds (backwards compatibility)
    const numValue = parseInt(trimmed, 10);
    if (!isNaN(numValue) && numValue >= 0) {
      return numValue;
    }

    return null;
  };

  // Preset configurations
  const presets = [
    {
      name: "Quick",
      description: "3 points",
      duration: 5,
      timestamps: [0, 60, 180], // 00:00, 01:00, 03:00
    },
    {
      name: "Standard",
      description: "6 points",
      duration: 5,
      timestamps: [0, 60, 120, 180, 240, 300], // Every minute for 5 min
    },
    {
      name: "Detailed",
      description: "8 points",
      duration: 8,
      timestamps: [0, 30, 60, 90, 120, 180, 240, 300], // Every 30s then every minute
    },
    {
      name: "DJ Mix",
      description: "4 key points",
      duration: 10,
      timestamps: [0, 45, 120, 240], // Intro, first drop, break, outro
    },
  ];

  const applyPreset = (preset: (typeof presets)[0]) => {
    setDuration(preset.duration);
    setTimestamps(preset.timestamps);
    saveSettings(enabled, preset.duration, preset.timestamps);
  };

  // Detect if current settings match a preset
  const getCurrentPresetName = (): string => {
    const matchingPreset = presets.find(
      (preset) =>
        preset.duration === duration &&
        preset.timestamps.length === timestamps.length &&
        preset.timestamps.every((t, i) => t === timestamps[i])
    );
    return matchingPreset ? matchingPreset.name : "Custom";
  };

  const updateTimestampInput = (index: number, inputValue: string) => {
    // Update the input field immediately for user feedback
    const newEditingValues = [...editingValues];
    newEditingValues[index] = inputValue;
    setEditingValues(newEditingValues);
  };

  const commitTimestampChange = (index: number) => {
    const inputValue = editingValues[index];
    const seconds = parseTimeToSeconds(inputValue);

    if (seconds !== null) {
      const updated = [...timestamps];
      updated[index] = Math.max(0, seconds);
      updated.sort((a, b) => a - b);
      handleTimestampsChange(updated);
    } else {
      // Invalid input, revert to original value
      const newEditingValues = [...editingValues];
      newEditingValues[index] = formatTimeForInput(timestamps[index]);
      setEditingValues(newEditingValues);
    }
  };

  const removeTimestamp = (index: number) => {
    const updated = timestamps.filter((_, i) => i !== index);
    const updatedEditing = editingValues.filter((_, i) => i !== index);
    setEditingValues(updatedEditing);
    handleTimestampsChange(updated);
  };

  const addTimestamp = () => {
    // Add a new timestamp at the end (last timestamp + 60s, or 0 if empty)
    const lastTime = timestamps.length > 0 ? timestamps[timestamps.length - 1] : -60;
    const newTime = lastTime + 60;
    const newTimestamps = [...timestamps, newTime].sort((a, b) => a - b);
    handleTimestampsChange(newTimestamps);
  };

  return (
    <div className="space-y-5" role="tabpanel" aria-labelledby="smartplay-tab">
      <p className="text-sm text-theme-muted">
        Smart Play automatically previews your track at multiple time points so you can quickly
        evaluate it.
      </p>

      {/* Enable/Disable Toggle */}
      <div
        className={cn(
          "flex items-center justify-between p-4 rounded-xl border border-theme cursor-pointer transition-colors hover:bg-white/5",
          enabled ? "bg-theme-primary-10" : "bg-white/[0.02]"
        )}
        onClick={() => handleEnabledChange(!enabled)}
      >
        <div>
          <p className="font-semibold text-theme">Smart Play</p>
          <p className="text-xs text-theme-muted">
            {enabled ? "Enabled - will auto-preview tracks" : "Disabled - manual playback only"}
          </p>
        </div>
        <div
          className={cn(
            "relative w-14 h-7 rounded-full transition-colors",
            enabled ? "bg-theme-primary-solid" : "bg-gray-500/40"
          )}
        >
          <div
            className={cn(
              "absolute top-1 w-5 h-5 rounded-full bg-white transition-transform",
              enabled ? "translate-x-8" : "translate-x-1"
            )}
          />
        </div>
      </div>

      {/* Current Configuration */}
      <div className="flex items-center justify-between p-3 rounded-lg border border-theme bg-theme-primary-8">
        <div>
          <p className="text-xs text-theme-muted">Current Configuration</p>
          <p className="text-sm font-bold text-theme">{getCurrentPresetName()}</p>
        </div>
        {getCurrentPresetName() === "Custom" && (
          <Badge
            variant="outline"
            className="text-xs bg-theme-primary-10 border-theme-primary text-theme-primary"
          >
            Custom
          </Badge>
        )}
      </div>

      {/* Quick Presets */}
      <div>
        <label className="block text-sm font-semibold text-theme mb-3">Quick Presets</label>
        <div className="grid grid-cols-2 gap-2">
          {presets.map((preset) => {
            const isActive = getCurrentPresetName() === preset.name;
            return (
              <button
                key={preset.name}
                onClick={() => applyPreset(preset)}
                className={cn(
                  "p-3 rounded-lg border text-left transition-all hover:scale-[1.02] hover:bg-white/5 focus:outline-none focus:ring-2 ring-theme-primary",
                  isActive
                    ? "border-theme-primary bg-theme-primary-10"
                    : "border-theme bg-transparent"
                )}
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold text-theme">{preset.name}</p>
                  {isActive && <Check className="w-4 h-4 text-theme-primary" />}
                </div>
                <p className="text-xs text-theme-muted">
                  {preset.description} • {preset.duration}s clips
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Clip Duration Slider */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <label className="text-sm font-semibold text-theme">Clip Duration</label>
          <span className="text-lg font-bold text-theme-primary">{duration}s</span>
        </div>
        <input
          type="range"
          min="3"
          max="15"
          value={duration}
          onChange={(e) => handleDurationChange(parseInt(e.target.value, 10))}
          className="w-full h-2 rounded-full appearance-none cursor-pointer"
          style={{
            background: `linear-gradient(to right, var(--theme-primary) 0%, var(--theme-primary) ${
              ((duration - 3) / 12) * 100
            }%, rgba(255,255,255,0.1) ${((duration - 3) / 12) * 100}%, rgba(255,255,255,0.1) 100%)`,
          }}
        />
        <div className="flex justify-between text-xs text-theme-muted mt-1">
          <span>3s</span>
          <span>15s</span>
        </div>
      </div>

      {/* Jump Points */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-sm font-semibold text-theme">Jump Points</label>
          <button
            onClick={addTimestamp}
            className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold text-theme-primary transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 ring-theme-primary"
          >
            <Plus className="w-3 h-3" />
            Add
          </button>
        </div>
        <p className="text-xs text-theme-muted mb-3">
          Enter times as MM:SS (e.g., 01:30 for 1 minute 30 seconds)
        </p>

        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {timestamps.map((time, index) => (
            <div key={index} className="flex items-center gap-2 p-2 rounded-lg bg-white/5 group">
              <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 bg-theme-primary-solid text-black">
                {index + 1}
              </span>
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={editingValues[index] || formatTimeForInput(time)}
                  onChange={(e) => updateTimestampInput(index, e.target.value)}
                  onBlur={() => commitTimestampChange(index)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      commitTimestampChange(index);
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder="MM:SS"
                  className="w-full px-3 py-2 rounded-lg bg-white/5 border border-theme text-theme text-sm font-mono focus:outline-none focus:ring-2 ring-theme-primary"
                  aria-label={`Jump point ${index + 1} time`}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-theme-muted pointer-events-none">
                  MM:SS
                </span>
              </div>
              <button
                onClick={() => removeTimestamp(index)}
                className="p-1.5 rounded-lg opacity-50 hover:opacity-100 hover:bg-red-500/20 text-red-400 transition-all flex-shrink-0"
                aria-label={`Remove point ${index + 1}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {timestamps.length === 0 && (
          <p className="text-center text-sm text-theme-muted py-4">
            No jump points. Click "Add" to create one.
          </p>
        )}
      </div>

      {/* Summary */}
      <div className="p-3 rounded-lg text-center text-sm bg-theme-primary-10">
        <span className="text-theme-muted">Total preview time: </span>
        <span className="font-bold text-theme-primary">{timestamps.length * duration}s</span>
        <span className="text-theme-muted">
          {" "}
          ({timestamps.length} × {duration}s clips)
        </span>
      </div>
    </div>
  );
}

// Edit Folder Settings Panel
interface EditFolderSettingsPanelProps {
  settings: { enabled: boolean; folderPath: string };
  onUpdate: (settings: { enabled: boolean; folderPath: string }) => void;
}

function EditFolderSettingsPanel({ settings, onUpdate }: EditFolderSettingsPanelProps) {
  const { selectFolder } = require("@/lib/tauri");

  const handleToggle = () => {
    onUpdate({ ...settings, enabled: !settings.enabled });
  };

  const handleSelectFolder = async () => {
    try {
      const folder = await selectFolder();
      if (folder) {
        onUpdate({ ...settings, folderPath: folder });
      }
    } catch (error) {
      console.error("Failed to select folder:", error);
    }
  };

  const handleClearFolder = () => {
    onUpdate({ ...settings, folderPath: "" });
  };

  return (
    <div className="space-y-6">
      {/* Description */}
      <div>
        <h3 className="text-lg font-bold mb-2 text-theme-primary">Edit Folder</h3>
        <p className="text-sm text-theme-muted">
          Enable an optional folder for tracks that need editing or improvements. Tracks sent to
          this folder will be marked for later processing.
        </p>
      </div>

      {/* Enable Toggle */}
      <div className="p-5 rounded-xl border border-theme bg-white/[0.03]">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h4 className="text-sm font-bold text-theme">Enable Edit Folder</h4>
            <p className="text-xs text-theme-muted mt-1">
              Show the "Edit" button (E key) during track review
            </p>
          </div>
          <button
            onClick={handleToggle}
            className={cn(
              "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 ring-theme-primary",
              settings.enabled ? "bg-green-500" : "bg-gray-600"
            )}
            role="switch"
            aria-checked={settings.enabled}
            aria-label="Toggle edit folder feature"
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                settings.enabled ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </div>

      {/* Folder Selection - Only shown when enabled */}
      {settings.enabled && (
        <div className="p-5 rounded-xl border border-theme bg-white/[0.03] space-y-4">
          <div>
            <h4 className="text-sm font-bold text-theme mb-1">Edit Folder Location</h4>
            <p className="text-xs text-theme-muted">
              Choose where tracks marked for editing will be moved
            </p>
          </div>

          {settings.folderPath ? (
            <div className="space-y-2">
              <div className="p-3 rounded-lg border border-theme-primary/30 bg-theme-primary-10 text-sm font-mono break-all text-theme-primary">
                {settings.folderPath}
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleSelectFolder}
                  variant="outline"
                  className="flex-1 border-theme"
                >
                  <FolderEdit className="w-4 h-4 mr-2" />
                  Change Folder
                </Button>
                <Button onClick={handleClearFolder} variant="ghost" className="px-4">
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ) : (
            <Button
              onClick={handleSelectFolder}
              className="w-full py-6 bg-theme-primary-solid text-black"
            >
              <FolderEdit className="w-4 h-4 mr-2" />
              Select Edit Folder
            </Button>
          )}
        </div>
      )}

      {/* Info Box */}
      <div className="p-5 rounded-xl text-sm border border-theme-success/20 bg-theme-success/10">
        <p className="text-theme">
          <strong className="text-theme-success">💡 Pro Tip:</strong>{" "}
          <span className="text-theme-muted">
            Use the Edit folder for tracks that have good potential but need improvements like
            better EQ, mastering, or metadata corrections.
          </span>
        </p>
      </div>
    </div>
  );
}

// Animation Settings Panel
interface AnimationSettingsPanelProps {
  settings: AnimationSettings;
  onUpdate: (settings: AnimationSettings) => void;
}

function AnimationSettingsPanel({ settings, onUpdate }: AnimationSettingsPanelProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  // Detect system reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const handleAnimationsToggle = () => {
    onUpdate({ ...settings, enabled: !settings.enabled });
  };

  const handleReducedMotionToggle = () => {
    onUpdate({ ...settings, reducedMotion: !settings.reducedMotion });
  };

  return (
    <div className="space-y-6">
      {/* Description */}
      <div>
        <h3 className="text-lg font-bold mb-2 text-theme-primary">Animation Settings</h3>
        <p className="text-sm text-theme-muted">
          Control animation behavior throughout the app. Disabling animations can improve
          performance on older devices and reduce visual distractions.
        </p>
      </div>

      {/* Animations Toggle */}
      <div className="p-5 rounded-xl border border-theme bg-white/[0.03]">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h4 className="text-sm font-bold text-theme">Enable Animations</h4>
            <p className="text-xs text-theme-muted mt-1">
              {settings.enabled
                ? "Animations are enabled for smooth transitions"
                : "Animations are disabled for better performance"}
            </p>
          </div>
          <button
            onClick={handleAnimationsToggle}
            className={cn(
              "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 ring-theme-primary",
              settings.enabled ? "bg-theme-primary-solid" : "bg-gray-600"
            )}
            role="switch"
            aria-checked={settings.enabled}
            aria-label="Toggle animations"
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                settings.enabled ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </div>

      {/* Reduced Motion Toggle */}
      <div className="p-5 rounded-xl border border-theme bg-white/[0.03]">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h4 className="text-sm font-bold text-theme">Respect System Preference</h4>
            <p className="text-xs text-theme-muted mt-1">
              {settings.reducedMotion
                ? "Following system's reduced motion preference"
                : "Ignoring system's reduced motion preference"}
            </p>
            {prefersReducedMotion && (
              <p className="text-xs text-theme-primary mt-2">
                ⚡ Your system has reduced motion enabled
              </p>
            )}
          </div>
          <button
            onClick={handleReducedMotionToggle}
            className={cn(
              "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 ring-theme-primary",
              settings.reducedMotion ? "bg-theme-primary-solid" : "bg-gray-600"
            )}
            role="switch"
            aria-checked={settings.reducedMotion}
            aria-label="Toggle reduced motion preference"
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                settings.reducedMotion ? "translate-x-6" : "translate-x-1"
              )}
            />
          </button>
        </div>
      </div>

      {/* Animation Preview */}
      <div className="p-5 rounded-xl border border-theme bg-white/[0.03]">
        <h4 className="text-sm font-bold text-theme mb-3">Preview</h4>
        <div className="flex items-center gap-4">
          {settings.enabled && !settings.reducedMotion && !prefersReducedMotion ? (
            <>
              <motion.div
                className="w-12 h-12 rounded-lg bg-theme-primary-solid"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              />
              <motion.div
                className="w-12 h-12 rounded-lg bg-theme-secondary"
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              />
              <motion.div
                className="w-12 h-12 rounded-lg bg-theme-success"
                animate={{ opacity: [1, 0.5, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-lg bg-theme-primary-solid" />
              <div className="w-12 h-12 rounded-lg bg-theme-secondary" />
              <div className="w-12 h-12 rounded-lg bg-theme-success" />
            </>
          )}
          <span className="text-xs text-theme-muted ml-2">
            {settings.enabled && !settings.reducedMotion && !prefersReducedMotion
              ? "Animations active"
              : "Animations disabled"}
          </span>
        </div>
      </div>

      {/* Info Box */}
      <div className="p-5 rounded-xl text-sm border border-theme-primary/20 bg-theme-primary/10">
        <p className="text-theme">
          <strong className="text-theme-primary">💡 Accessibility:</strong>{" "}
          <span className="text-theme-muted">
            Reducing motion can help users who are sensitive to movement or have vestibular
            disorders. The app will automatically respect your system's accessibility settings when
            "Respect System Preference" is enabled.
          </span>
        </p>
      </div>
    </div>
  );
}
