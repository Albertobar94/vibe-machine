"use client";

import {
  AlertTriangle,
  Check,
  Heart,
  Loader2,
  Music,
  Pause,
  Play,
  Settings,
  SkipForward,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useApp } from "@/lib/store";
import { themes } from "@/lib/themes";

export default function ShowcasePage() {
  const { theme: currentTheme, setTheme } = useApp();
  const [progress, setProgress] = useState(65);

  return (
    <div className="min-h-screen p-8 bg-theme">
      <div className="mx-auto max-w-6xl space-y-12">
        {/* Header */}
        <header className="space-y-4 text-center">
          <h1 className="text-4xl font-bold text-theme-primary">Component Showcase</h1>
          <p className="text-theme-muted">Development-only page for testing UI components</p>
          <Badge
            variant="outline"
            className="border-theme-primary text-theme-primary bg-theme-primary-10"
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
                className={`rounded-lg border px-4 py-2 transition-all ${
                  currentTheme.id === t.id
                    ? "border-theme-primary bg-theme-primary-15"
                    : "bg-white/5 border-theme hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="h-4 w-4 rounded-full"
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
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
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
              <h4 className="mb-3 text-sm font-medium text-theme-muted">Variants</h4>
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
              <h4 className="mb-3 text-sm font-medium text-theme-muted">Sizes</h4>
              <div className="flex flex-wrap items-end gap-4">
                <ActionButton icon={<Heart />} label="Small" variant="primary" size="sm" />
                <ActionButton icon={<Heart />} label="Medium" variant="primary" size="md" />
                <ActionButton icon={<Heart />} label="Large" variant="primary" size="lg" />
                <ActionButton icon={<Heart />} label="XL" variant="primary" size="xl" />
              </div>
            </div>

            <div>
              <h4 className="mb-3 text-sm font-medium text-theme-muted">With Shortcuts</h4>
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
              <h4 className="mb-3 text-sm font-medium text-theme-muted">Compact</h4>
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
            <Button className="text-black bg-theme-primary-solid">Primary</Button>
            <Button variant="outline" className="bg-white/[0.03] border-theme">
              Outline
            </Button>
            <Button variant="ghost" className="hover:bg-white/10">
              Ghost
            </Button>
            <Button disabled className="text-black bg-theme-primary-solid">
              Disabled
            </Button>
          </div>
        </Section>

        {/* Cards */}
        <Section title="Cards">
          <div className="grid gap-6 md:grid-cols-2">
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

            <Card className="bg-theme-card backdrop-blur-xl border-theme">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-theme-primary-15">
                    <Music className="h-6 w-6 text-theme-primary" />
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
            <Badge className="text-black bg-theme-primary-solid">Primary</Badge>
            <Badge variant="outline" className="text-theme-muted border-theme">
              Outline
            </Badge>
            <Badge className="text-black bg-theme-success-solid">Success</Badge>
            <Badge className="text-white bg-theme-danger-solid">Danger</Badge>
            <Badge
              variant="outline"
              className="border-theme-primary text-theme-primary bg-theme-primary-10"
            >
              Accent
            </Badge>
          </div>
        </Section>

        {/* Progress */}
        <Section title="Progress">
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex justify-between">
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
          <div className="grid gap-6 md:grid-cols-3">
            {/* Loading */}
            <Card className="bg-theme-card border-theme">
              <CardContent className="p-6 text-center">
                <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-theme-primary" />
                <p className="text-theme-muted">Loading...</p>
              </CardContent>
            </Card>

            {/* Success */}
            <Card className="bg-theme-card border-theme">
              <CardContent className="p-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-theme-success-10">
                  <Check className="h-6 w-6 text-theme-success" />
                </div>
                <p className="text-theme">Success!</p>
              </CardContent>
            </Card>

            {/* Error */}
            <Card className="bg-theme-card border-theme">
              <CardContent className="p-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10">
                  <AlertTriangle className="h-6 w-6 text-red-500" />
                </div>
                <p className="text-theme">Error State</p>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* Shadows */}
        <Section title="Shadows">
          <div className="flex flex-wrap gap-8">
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl shadow-theme-primary bg-theme-primary-solid">
              <span className="text-xs text-black">Light</span>
            </div>
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-theme-primary-solid shadow-theme-primary-md">
              <span className="text-xs text-black">Medium</span>
            </div>
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-theme-primary-solid shadow-theme-primary-featured">
              <span className="text-xs text-black">Featured</span>
            </div>
          </div>
        </Section>

        {/* Gradients */}
        <Section title="Gradients">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex h-32 items-end justify-center rounded-2xl border pb-4 border-theme bg-gradient-to-t-theme">
              <span className="text-sm text-theme-muted">bg-gradient-to-t-theme</span>
            </div>
            <div className="flex h-32 items-center justify-center rounded-2xl border border-theme bg-radial-glow-primary">
              <span className="text-sm text-theme">bg-radial-glow-primary</span>
            </div>
          </div>
        </Section>

        {/* Footer */}
        <footer className="border-t py-8 text-center border-theme">
          <p className="text-sm text-theme-muted">This page is only visible in development mode</p>
        </footer>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold text-theme">{title}</h2>
      <div className="rounded-2xl border bg-white/[0.02] p-6 border-theme">{children}</div>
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
      className={`flex h-20 items-center justify-center rounded-xl ${className} ${
        border ? "border border-theme" : ""
      }`}
    >
      <span className={`text-sm font-medium ${textClass}`}>{name}</span>
    </div>
  );
}
