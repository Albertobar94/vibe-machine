"use client";

import { Check, ChevronDown, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { SmartPlayPreset, SmartPlaySettings } from "@/lib/store";
import { useApp } from "@/lib/store";
import { cn } from "@/lib/utils";

interface SmartPlaySettingsPanelProps {
  settings: SmartPlaySettings;
  onUpdate: (settings: SmartPlaySettings) => void;
}

export function SmartPlaySettingsPanel({ settings, onUpdate }: SmartPlaySettingsPanelProps) {
  const {
    profile,
    applySmartPlayPreset,
    addSmartPlayPreset,
    removeSmartPlayPreset,
    restoreDefaultPresets,
  } = useApp();
  const presets = profile.smartPlayPresets || [];
  const hasPresets = presets.length > 0;

  const [enabled, setEnabled] = useState(settings.enabled);
  const [duration, setDuration] = useState(settings.duration);
  const [timestamps, setTimestamps] = useState(settings.timestamps);
  const [editingValues, setEditingValues] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showSavePreset, setShowSavePreset] = useState(false);
  const [newPresetName, setNewPresetName] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const savePresetInputRef = useRef<HTMLInputElement>(null);

  // Format seconds to MM:SS for display/input
  const formatTimeForInput = useCallback((seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }, []);

  // Initialize editing values from timestamps
  useEffect(() => {
    const timer = setTimeout(() => {
      setEditingValues(timestamps.map((t) => formatTimeForInput(t)));
    }, 0);
    return () => clearTimeout(timer);
  }, [timestamps, formatTimeForInput]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Auto-save when settings change
  const saveSettings = useCallback(
    (newEnabled: boolean, newDuration: number, newTimestamps: number[]) => {
      onUpdate({ enabled: newEnabled, duration: newDuration, timestamps: newTimestamps });
    },
    [onUpdate]
  );

  const handleEnabledChange = (value: boolean) => {
    // Can't enable if no presets exist
    if (value && !hasPresets) return;
    setEnabled(value);
    saveSettings(value, duration, timestamps);
  };

  // Sync persisted settings when presets are deleted
  useEffect(() => {
    if (!hasPresets && settings.enabled) {
      // Presets were deleted while enabled - persist the disabled state
      onUpdate({ enabled: false, duration, timestamps });
    }
  }, [hasPresets, settings.enabled, duration, timestamps, onUpdate]);

  const handleDurationChange = (value: number) => {
    setDuration(value);
    saveSettings(enabled, value, timestamps);
  };

  const handleTimestampsChange = (newTimestamps: number[]) => {
    setTimestamps(newTimestamps);
    saveSettings(enabled, duration, newTimestamps);
  };

  // Parse MM:SS or M:SS to seconds
  const parseTimeToSeconds = (timeStr: string): number | null => {
    const trimmed = timeStr.trim();
    const match = trimmed.match(/^(\d+):(\d{2})$/);
    if (match) {
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      if (secs < 60) {
        return mins * 60 + secs;
      }
    }
    const numValue = parseInt(trimmed, 10);
    if (!isNaN(numValue) && numValue >= 0) {
      return numValue;
    }
    return null;
  };

  const handlePresetSelect = (preset: SmartPlayPreset) => {
    applySmartPlayPreset(preset.id);
    setDuration(preset.duration);
    setTimestamps([...preset.timestamps]);
    setDropdownOpen(false);
  };

  const handleSavePreset = () => {
    const trimmedName = newPresetName.trim();
    if (!trimmedName) return;

    addSmartPlayPreset(trimmedName);
    setNewPresetName("");
    setShowSavePreset(false);
  };

  const handleDeletePreset = (e: React.MouseEvent, presetId: string) => {
    e.stopPropagation(); // Prevent selecting the preset
    removeSmartPlayPreset(presetId);
  };

  const handleShowSavePreset = () => {
    setShowSavePreset(true);
    setTimeout(() => savePresetInputRef.current?.focus(), 0);
  };

  // Detect if current settings match a preset
  const getCurrentPreset = (): SmartPlayPreset | null => {
    return (
      presets.find(
        (preset) =>
          preset.duration === duration &&
          preset.timestamps.length === timestamps.length &&
          preset.timestamps.every((t, i) => t === timestamps[i])
      ) || null
    );
  };

  const updateTimestampInput = (index: number, inputValue: string) => {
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
    if (timestamps.length >= 12) return; // Max 12 points
    const lastTime = timestamps.length > 0 ? timestamps[timestamps.length - 1] : -60;
    const newTime = lastTime + 60;
    const newTimestamps = [...timestamps, newTime].sort((a, b) => a - b);
    handleTimestampsChange(newTimestamps);
  };

  const currentPreset = getCurrentPreset();

  return (
    <div className="space-y-5" role="tabpanel" aria-labelledby="smartplay-tab">
      {/* Enable/Disable Toggle - Full width header */}
      <div
        className={cn(
          "flex items-center justify-between rounded-xl border p-4 transition-all border-theme",
          !hasPresets && "cursor-not-allowed opacity-50",
          hasPresets && "cursor-pointer",
          enabled && hasPresets ? "border-theme-primary/30 bg-theme-primary-10" : "bg-white/[0.02]",
          hasPresets && !enabled && "hover:bg-white/5"
        )}
        onClick={() => hasPresets && handleEnabledChange(!enabled)}
        data-testid="smart-play-toggle"
      >
        <div>
          <p className="font-semibold text-theme">Smart Play</p>
          <p className="text-xs text-theme-muted">
            {!hasPresets
              ? "No presets available - add or restore presets to enable"
              : enabled
                ? "Auto-preview tracks at multiple time points"
                : "Manual playback only"}
          </p>
        </div>
        <div
          className={cn(
            "relative h-7 w-14 rounded-full transition-colors",
            enabled && hasPresets ? "bg-theme-primary-solid" : "bg-white/20"
          )}
        >
          <div
            className={cn(
              "absolute top-1 h-5 w-5 rounded-full bg-white shadow-md transition-transform",
              enabled && hasPresets ? "translate-x-8" : "translate-x-1"
            )}
          />
        </div>
      </div>

      {/* Preset and Duration Row */}
      <div className="grid grid-cols-2 gap-4">
        {/* Preset Dropdown */}
        <div>
          <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-theme-muted">
            Preset
          </label>
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex h-11 w-full items-center justify-between rounded-lg border bg-white/5 px-3 text-left ring-theme-primary transition-colors border-theme hover:bg-white/10 focus:outline-none focus:ring-2"
            >
              <span className="font-medium text-theme">{currentPreset?.name || "Custom"}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-theme-muted transition-transform",
                  dropdownOpen && "rotate-180"
                )}
              />
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 right-0 top-full z-10 mt-1 overflow-hidden rounded-lg border bg-[#1a1a1a] shadow-xl border-theme">
                {presets.length === 0 ? (
                  <div className="px-3 py-4 text-center">
                    <p className="text-sm text-theme-muted">No presets available</p>
                    <button
                      onClick={() => {
                        restoreDefaultPresets();
                        setDropdownOpen(false);
                      }}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-theme-primary transition-colors hover:bg-white/15"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Restore Default Presets
                    </button>
                  </div>
                ) : (
                  <>
                    {presets.map((preset) => {
                      const isActive = currentPreset?.id === preset.id;
                      return (
                        <div
                          key={preset.id}
                          className={cn(
                            "flex w-full items-center justify-between px-3 py-2.5 transition-colors hover:bg-white/10",
                            isActive && "bg-theme-primary-10"
                          )}
                        >
                          <button
                            onClick={() => handlePresetSelect(preset)}
                            className="flex-1 text-left"
                          >
                            <p className="text-sm font-medium text-theme">
                              {preset.name}
                              {preset.isBuiltIn && (
                                <span className="ml-1.5 text-xs text-theme-muted">(default)</span>
                              )}
                            </p>
                            <p className="text-xs text-theme-muted">
                              {preset.timestamps.length} points • {preset.duration}s
                            </p>
                          </button>
                          <div className="flex items-center gap-2">
                            {isActive && <Check className="h-4 w-4 text-theme-primary" />}
                            <button
                              onClick={(e) => handleDeletePreset(e, preset.id)}
                              className="flex h-6 w-6 items-center justify-center rounded text-red-400 opacity-60 transition-all hover:bg-red-500/20 hover:opacity-100"
                              aria-label={`Delete preset ${preset.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Clip Duration */}
        <div>
          <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-theme-muted">
            Duration: <span className="font-bold text-theme">{duration}s</span>
          </label>
          <div className="flex h-11 items-center gap-3 rounded-lg border bg-white/5 px-3 border-theme">
            <span className="text-xs text-theme-muted">3s</span>
            <input
              type="range"
              min="3"
              max="15"
              value={duration}
              onChange={(e) => handleDurationChange(parseInt(e.target.value, 10))}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full"
              style={{
                background: `linear-gradient(to right, var(--theme-primary) 0%, var(--theme-primary) ${
                  ((duration - 3) / 12) * 100
                }%, rgba(255,255,255,0.15) ${((duration - 3) / 12) * 100}%, rgba(255,255,255,0.15) 100%)`,
              }}
              data-testid="smart-play-duration-slider"
            />
            <span className="text-xs text-theme-muted">15s</span>
          </div>
        </div>
      </div>

      {/* Save as Preset */}
      <div className="rounded-lg border border-dashed p-3 border-theme">
        {showSavePreset ? (
          <div className="flex items-center gap-2">
            <input
              ref={savePresetInputRef}
              type="text"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSavePreset();
                if (e.key === "Escape") {
                  setShowSavePreset(false);
                  setNewPresetName("");
                }
              }}
              placeholder="Enter preset name..."
              className="flex-1 rounded-lg border bg-white/5 px-3 py-2 text-sm ring-theme-primary text-theme border-theme placeholder:text-theme-muted focus:outline-none focus:ring-2"
            />
            <button
              onClick={handleSavePreset}
              disabled={!newPresetName.trim()}
              className={cn(
                "flex h-9 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium transition-colors",
                newPresetName.trim()
                  ? "text-black bg-theme-primary-solid hover:opacity-90"
                  : "cursor-not-allowed bg-white/10 text-theme-muted"
              )}
              aria-label="Save preset"
            >
              <Check className="h-4 w-4" />
              Save
            </button>
            <button
              onClick={() => {
                setShowSavePreset(false);
                setNewPresetName("");
              }}
              className="flex h-9 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium text-theme-muted transition-colors hover:bg-white/10"
              aria-label="Cancel"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={handleShowSavePreset}
            className="flex w-full items-center justify-center gap-2 py-1 text-sm font-medium text-theme-muted transition-colors hover:text-theme"
          >
            <Save className="h-4 w-4" />
            {currentPreset ? "Save as new preset" : "Save current settings as preset"}
          </button>
        )}
      </div>

      {/* Jump Points Grid */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <label className="text-sm font-semibold text-theme">
            Jump Points{" "}
            <span className="font-normal text-theme-muted">({timestamps.length}/12)</span>
          </label>
          <button
            onClick={addTimestamp}
            disabled={timestamps.length >= 12}
            className={cn(
              "flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ring-theme-primary transition-colors focus:outline-none focus:ring-2",
              timestamps.length >= 12
                ? "cursor-not-allowed text-theme-muted opacity-50"
                : "text-theme-primary hover:bg-white/10"
            )}
          >
            <Plus className="h-3 w-3" />
            Add Point
          </button>
        </div>

        {/* 4-column Grid */}
        <div className="grid grid-cols-4 gap-2">
          {timestamps.map((time, index) => (
            <div key={index} className="flex items-center gap-1.5 rounded-lg bg-white/5 p-2">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-black bg-theme-primary-solid">
                {index + 1}
              </span>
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
                className="w-full min-w-0 rounded border bg-white/5 px-2 py-1.5 font-mono text-xs ring-theme-primary text-theme border-theme focus:outline-none focus:ring-1"
                aria-label={`Jump point ${index + 1} time`}
              />
              <button
                onClick={() => removeTimestamp(index)}
                className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded text-red-400 opacity-60 transition-all hover:bg-red-500/20 hover:opacity-100"
                aria-label={`Remove point ${index + 1}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {timestamps.length === 0 && (
          <div className="rounded-lg border border-dashed p-6 text-center border-theme">
            <p className="text-sm text-theme-muted">No jump points configured.</p>
            <p className="mt-1 text-xs text-theme-muted">Click "Add Point" to create one.</p>
          </div>
        )}
      </div>

      {/* Summary or Restore Defaults */}
      {hasPresets ? (
        <div className="rounded-lg border p-3 text-center text-sm bg-theme-primary-10 border-theme">
          <span className="text-theme-muted">Total preview time: </span>
          <span className="font-bold text-theme-primary">{timestamps.length * duration}s</span>
          <span className="text-theme-muted">
            {" "}
            ({timestamps.length} × {duration}s clips)
          </span>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-6 text-center border-theme">
          <RotateCcw className="mx-auto mb-3 h-8 w-8 text-theme-muted" />
          <p className="text-sm font-medium text-theme">No presets available</p>
          <p className="mt-1 text-xs text-theme-muted">
            Smart Play is disabled. Restore default presets or create a custom one.
          </p>
          <button
            onClick={restoreDefaultPresets}
            className="mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-black transition-colors bg-theme-primary-solid hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" />
            Restore Default Presets
          </button>
        </div>
      )}
    </div>
  );
}
