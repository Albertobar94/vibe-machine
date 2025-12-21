"use client";

import { useState } from "react";
import {
  Heart,
  Trash2,
  SkipForward,
  Play,
  Pause,
  Settings,
  Music,
  Check,
  X,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { themes } from "@/lib/themes";
import { useApp } from "@/lib/store";

export default function ShowcasePage() {
  const { theme: currentTheme, setTheme } = useApp();
  const [progress, setProgress] = useState(65);

  return (
    <div className="min-h-screen bg-theme p-8">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <header className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-theme-primary">Component Showcase</h1>
          <p className="text-theme-muted">Development-only page for testing UI components</p>
          <Badge
            variant="outline"
            className="bg-theme-primary-10 border-theme-primary text-theme-primary"
          >
            DEV MODE
          </Badge>
        </header>

        {/* Theme Selector */}
        <Section title="Active Theme">
          <div className="flex flex-wrap gap-3">
            {themes.map((t) => (
              <button
                key={t.id}
                onClick={() => setTheme(t.id)}
                className={`px-4 py-2 rounded-lg border transition-all ${
                  currentTheme.id === t.id
                    ? "border-theme-primary bg-theme-primary-15"
                    : "border-theme bg-white/5 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: t.colors.primary }}
                  />
                  <span className="text-sm text-theme">{t.name}</span>
                </div>
              </button>
            ))}
          </div>
        </Section>

        {/* Color Palette */}
        <Section title="Color Palette">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <ColorSwatch name="Primary" className="bg-theme-primary-solid" textClass="text-black" />
            <ColorSwatch name="Success" className="bg-theme-success-solid" textClass="text-black" />
            <ColorSwatch name="Danger" className="bg-theme-danger-solid" textClass="text-white" />
            <ColorSwatch
              name="Secondary"
              className="bg-theme-secondary-solid"
              textClass="text-white"
            />
            <ColorSwatch name="Background" className="bg-theme" textClass="text-theme" border />
            <ColorSwatch name="Card" className="bg-theme-card" textClass="text-theme" border />
            <ColorSwatch
              name="Primary 15%"
              className="bg-theme-primary-15"
              textClass="text-theme"
              border
            />
            <ColorSwatch
              name="Primary 30%"
              className="bg-theme-primary-30"
              textClass="text-theme"
              border
            />
          </div>
        </Section>

        {/* Text Colors */}
        <Section title="Text Colors">
          <div className="space-y-2">
            <p className="text-theme">text-theme - Primary text color</p>
            <p className="text-theme-primary">text-theme-primary - Accent text</p>
            <p className="text-theme-secondary">text-theme-secondary - Secondary text</p>
            <p className="text-theme-muted">text-theme-muted - Muted/subdued text</p>
            <p className="text-theme-success">text-theme-success - Success state</p>
            <p className="text-theme-danger">text-theme-danger - Danger state</p>
          </div>
        </Section>

        {/* Action Buttons */}
        <Section title="Action Buttons">
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-medium text-theme-muted mb-3">Variants</h4>
              <div className="flex flex-wrap gap-4">
                <ActionButton icon={<Heart />} label="Primary" variant="primary" size="lg" />
                <ActionButton icon={<Check />} label="Success" variant="success" size="lg" />
                <ActionButton icon={<Trash2 />} label="Danger" variant="danger" size="lg" />
                <ActionButton icon={<Settings />} label="Secondary" variant="secondary" size="lg" />
                <ActionButton icon={<SkipForward />} label="Muted" variant="muted" size="lg" />
                <ActionButton icon={<X />} label="Ghost" variant="ghost" size="lg" />
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-theme-muted mb-3">Sizes</h4>
              <div className="flex flex-wrap items-end gap-4">
                <ActionButton icon={<Heart />} label="Small" variant="primary" size="sm" />
                <ActionButton icon={<Heart />} label="Medium" variant="primary" size="md" />
                <ActionButton icon={<Heart />} label="Large" variant="primary" size="lg" />
                <ActionButton icon={<Heart />} label="XL" variant="primary" size="xl" />
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-theme-muted mb-3">With Shortcuts</h4>
              <div className="flex flex-wrap gap-4">
                <ActionButton
                  icon={<Heart />}
                  label="Keep"
                  shortcut="A"
                  variant="primary"
                  size="xl"
                  featured
                />
                <ActionButton
                  icon={<Trash2 />}
                  label="Delete"
                  shortcut="D"
                  variant="danger"
                  size="lg"
                />
                <ActionButton
                  icon={<SkipForward />}
                  label="Skip"
                  shortcut="S"
                  variant="ghost"
                  size="md"
                />
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-theme-muted mb-3">Compact</h4>
              <div className="flex flex-wrap gap-3">
                <ActionButton icon={<Play />} label="Play" variant="primary" size="compact" />
                <ActionButton icon={<Pause />} label="Pause" variant="muted" size="compact" />
                <ActionButton
                  icon={<Settings />}
                  label="Settings"
                  shortcut="S"
                  variant="primary"
                  size="compactPrimary"
                />
              </div>
            </div>
          </div>
        </Section>

        {/* Standard Buttons */}
        <Section title="Standard Buttons">
          <div className="flex flex-wrap gap-4">
            <Button className="bg-theme-primary-solid text-black">Primary</Button>
            <Button variant="outline" className="border-theme bg-white/[0.03]">
              Outline
            </Button>
            <Button variant="ghost" className="hover:bg-white/10">
              Ghost
            </Button>
            <Button disabled className="bg-theme-primary-solid text-black">
              Disabled
            </Button>
          </div>
        </Section>

        {/* Cards */}
        <Section title="Cards">
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="bg-theme-card border-theme">
              <CardHeader>
                <CardTitle className="text-theme">Card Title</CardTitle>
                <CardDescription className="text-theme-muted">
                  Card description text goes here
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-theme-secondary">Card content area</p>
              </CardContent>
            </Card>

            <Card className="bg-theme-card border-theme backdrop-blur-xl">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-theme-primary-15 flex items-center justify-center">
                    <Music className="w-6 h-6 text-theme-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-theme">With Icon</h3>
                    <p className="text-sm text-theme-muted">Backdrop blur effect</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* Badges */}
        <Section title="Badges">
          <div className="flex flex-wrap gap-3">
            <Badge className="bg-theme-primary-solid text-black">Primary</Badge>
            <Badge variant="outline" className="border-theme text-theme-muted">
              Outline
            </Badge>
            <Badge className="bg-theme-success-solid text-black">Success</Badge>
            <Badge className="bg-theme-danger-solid text-white">Danger</Badge>
            <Badge
              variant="outline"
              className="bg-theme-primary-10 border-theme-primary text-theme-primary"
            >
              Accent
            </Badge>
          </div>
        </Section>

        {/* Progress */}
        <Section title="Progress">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-theme-muted">Progress: {progress}%</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  className="w-32"
                />
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </div>
        </Section>

        {/* States */}
        <Section title="States">
          <div className="grid md:grid-cols-3 gap-6">
            {/* Loading */}
            <Card className="bg-theme-card border-theme">
              <CardContent className="p-6 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-theme-primary mx-auto mb-3" />
                <p className="text-theme-muted">Loading...</p>
              </CardContent>
            </Card>

            {/* Success */}
            <Card className="bg-theme-card border-theme">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-theme-success-10 flex items-center justify-center mx-auto mb-3">
                  <Check className="w-6 h-6 text-theme-success" />
                </div>
                <p className="text-theme">Success!</p>
              </CardContent>
            </Card>

            {/* Error */}
            <Card className="bg-theme-card border-theme">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-3">
                  <AlertTriangle className="w-6 h-6 text-red-500" />
                </div>
                <p className="text-theme">Error State</p>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* Shadows */}
        <Section title="Shadows">
          <div className="flex flex-wrap gap-8">
            <div className="w-24 h-24 rounded-2xl bg-theme-primary-solid shadow-theme-primary flex items-center justify-center">
              <span className="text-black text-xs">Light</span>
            </div>
            <div className="w-24 h-24 rounded-2xl bg-theme-primary-solid shadow-theme-primary-md flex items-center justify-center">
              <span className="text-black text-xs">Medium</span>
            </div>
            <div className="w-24 h-24 rounded-2xl bg-theme-primary-solid shadow-theme-primary-featured flex items-center justify-center">
              <span className="text-black text-xs">Featured</span>
            </div>
          </div>
        </Section>

        {/* Gradients */}
        <Section title="Gradients">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="h-32 rounded-2xl bg-gradient-to-t-theme border border-theme flex items-end justify-center pb-4">
              <span className="text-theme-muted text-sm">bg-gradient-to-t-theme</span>
            </div>
            <div className="h-32 rounded-2xl bg-radial-glow-primary border border-theme flex items-center justify-center">
              <span className="text-theme text-sm">bg-radial-glow-primary</span>
            </div>
          </div>
        </Section>

        {/* Footer */}
        <footer className="text-center py-8 border-t border-theme">
          <p className="text-theme-muted text-sm">This page is only visible in development mode</p>
        </footer>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold text-theme">{title}</h2>
      <div className="p-6 rounded-2xl border border-theme bg-white/[0.02]">{children}</div>
    </section>
  );
}

function ColorSwatch({
  name,
  className,
  textClass,
  border,
}: {
  name: string;
  className: string;
  textClass: string;
  border?: boolean;
}) {
  return (
    <div
      className={`h-20 rounded-xl flex items-center justify-center ${className} ${
        border ? "border border-theme" : ""
      }`}
    >
      <span className={`text-sm font-medium ${textClass}`}>{name}</span>
    </div>
  );
}
