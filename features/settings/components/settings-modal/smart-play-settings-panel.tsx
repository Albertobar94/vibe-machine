"use client";

import { Check, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { SmartPlaySettings } from "@/lib/store";
import { cn } from "@/lib/utils";

interface SmartPlaySettingsPanelProps {
  settings: SmartPlaySettings;
  onUpdate: (settings: SmartPlaySettings) => void;
}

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

export function SmartPlaySettingsPanel({ settings, onUpdate }: SmartPlaySettingsPanelProps) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [duration, setDuration] = useState(settings.duration);
  const [timestamps, setTimestamps] = useState(settings.timestamps);
  const [editingValues, setEditingValues] = useState<string[]>([]);

  // Format seconds to MM:SS for display/input (must be before useEffect)
  const formatTimeForInput = useCallback((seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }, []);

  // Initialize editing values from timestamps
  useEffect(() => {
    // Use setTimeout to avoid synchronous setState in effect
    const timer = setTimeout(() => {
      setEditingValues(timestamps.map((t) => formatTimeForInput(t)));
    }, 0);
    return () => clearTimeout(timer);
  }, [timestamps, formatTimeForInput]);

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
          "flex cursor-pointer items-center justify-between rounded-xl border p-4 transition-colors border-theme hover:bg-white/5",
          enabled ? "bg-theme-primary-10" : "bg-white/[0.02]"
        )}
        onClick={() => handleEnabledChange(!enabled)}
        data-testid="smart-play-toggle"
      >
        <div>
          <p className="font-semibold text-theme">Smart Play</p>
          <p className="text-xs text-theme-muted">
            {enabled ? "Enabled - will auto-preview tracks" : "Disabled - manual playback only"}
          </p>
        </div>
        <div
          className={cn(
            "relative h-7 w-14 rounded-full transition-colors",
            enabled ? "bg-theme-primary-solid" : "bg-gray-500/40"
          )}
        >
          <div
            className={cn(
              "absolute top-1 h-5 w-5 rounded-full bg-white transition-transform",
              enabled ? "translate-x-8" : "translate-x-1"
            )}
          />
        </div>
      </div>

      {/* Current Configuration */}
      <div className="flex items-center justify-between rounded-lg border p-3 bg-theme-primary-8 border-theme">
        <div>
          <p className="text-xs text-theme-muted">Current Configuration</p>
          <p className="text-sm font-bold text-theme">{getCurrentPresetName()}</p>
        </div>
        {getCurrentPresetName() === "Custom" && (
          <Badge
            variant="outline"
            className="border-theme-primary text-xs text-theme-primary bg-theme-primary-10"
          >
            Custom
          </Badge>
        )}
      </div>

      {/* Quick Presets */}
      <div>
        <label className="mb-3 block text-sm font-semibold text-theme">Quick Presets</label>
        <div className="grid grid-cols-2 gap-2">
          {presets.map((preset) => {
            const isActive = getCurrentPresetName() === preset.name;
            return (
              <button
                key={preset.name}
                onClick={() => applyPreset(preset)}
                className={cn(
                  "rounded-lg border p-3 text-left ring-theme-primary transition-all hover:scale-[1.02] hover:bg-white/5 focus:outline-none focus:ring-2",
                  isActive
                    ? "border-theme-primary bg-theme-primary-10"
                    : "bg-transparent border-theme"
                )}
              >
                <div className="mb-1 flex items-center justify-between">
                  <p className="text-sm font-semibold text-theme">{preset.name}</p>
                  {isActive && <Check className="h-4 w-4 text-theme-primary" />}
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
        <div className="mb-3 flex items-center justify-between">
          <label className="text-sm font-semibold text-theme">Clip Duration</label>
          <span className="text-lg font-bold text-theme-primary">{duration}s</span>
        </div>
        <input
          type="range"
          min="3"
          max="15"
          value={duration}
          onChange={(e) => handleDurationChange(parseInt(e.target.value, 10))}
          className="h-2 w-full cursor-pointer appearance-none rounded-full"
          style={{
            background: `linear-gradient(to right, var(--theme-primary) 0%, var(--theme-primary) ${
              ((duration - 3) / 12) * 100
            }%, rgba(255,255,255,0.1) ${((duration - 3) / 12) * 100}%, rgba(255,255,255,0.1) 100%)`,
          }}
          data-testid="smart-play-duration-slider"
        />
        <div className="mt-1 flex justify-between text-xs text-theme-muted">
          <span>3s</span>
          <span>15s</span>
        </div>
      </div>

      {/* Jump Points */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-sm font-semibold text-theme">Jump Points</label>
          <button
            onClick={addTimestamp}
            className="flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold text-theme-primary ring-theme-primary transition-colors hover:bg-white/10 focus:outline-none focus:ring-2"
          >
            <Plus className="h-3 w-3" />
            Add
          </button>
        </div>
        <p className="mb-3 text-xs text-theme-muted">
          Enter times as MM:SS (e.g., 01:30 for 1 minute 30 seconds)
        </p>

        <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
          {timestamps.map((time, index) => (
            <div key={index} className="group flex items-center gap-2 rounded-lg bg-white/5 p-2">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-black bg-theme-primary-solid">
                {index + 1}
              </span>
              <div className="relative flex-1">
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
                  className="w-full rounded-lg border bg-white/5 px-3 py-2 font-mono text-sm ring-theme-primary text-theme border-theme focus:outline-none focus:ring-2"
                  aria-label={`Jump point ${index + 1} time`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-theme-muted">
                  MM:SS
                </span>
              </div>
              <button
                onClick={() => removeTimestamp(index)}
                className="flex-shrink-0 rounded-lg p-1.5 text-red-400 opacity-50 transition-all hover:bg-red-500/20 hover:opacity-100"
                aria-label={`Remove point ${index + 1}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {timestamps.length === 0 && (
          <p className="py-4 text-center text-sm text-theme-muted">
            No jump points. Click "Add" to create one.
          </p>
        )}
      </div>

      {/* Summary */}
      <div className="rounded-lg p-3 text-center text-sm bg-theme-primary-10">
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
