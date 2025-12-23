"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Folder,
  FolderInput,
  Heart,
  Keyboard,
  Music,
  Play,
  SkipForward,
  ThumbsUp,
  Trash2,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

import { useOnboardingMachine } from "../hooks/useOnboardingMachine";

// Visual illustration components for each step
function WelcomeIllustration() {
  return (
    <div className="flex items-center justify-center gap-3 py-4">
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
        className="flex h-14 w-14 items-center justify-center rounded-xl border border-green-500/30 bg-gradient-to-br from-green-500/20 to-green-500/5"
      >
        <ThumbsUp className="h-7 w-7 text-green-500" />
      </motion.div>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
        className="from-theme-primary/30 to-theme-primary/10 border-theme-primary/40 flex h-16 w-16 items-center justify-center rounded-2xl border bg-gradient-to-br shadow-lg shadow-theme-primary/20"
      >
        <Music className="h-8 w-8 text-theme-primary" />
      </motion.div>
      <motion.div
        initial={{ scale: 0, rotate: 180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 200 }}
        className="flex h-14 w-14 items-center justify-center rounded-xl border border-red-500/30 bg-gradient-to-br from-red-500/20 to-red-500/5"
      >
        <Trash2 className="h-7 w-7 text-red-500" />
      </motion.div>
    </div>
  );
}

function KeyboardIllustration() {
  const keys = [
    { key: "A", label: "Keep", color: "green", icon: ThumbsUp },
    { key: "D", label: "Delete", color: "red", icon: Trash2 },
    { key: "S", label: "Skip", color: "yellow", icon: SkipForward },
  ];

  return (
    <div className="flex items-center justify-center gap-2 py-4">
      {keys.map((item, i) => (
        <motion.div
          key={item.key}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 + i * 0.1 }}
          className="flex flex-col items-center gap-1"
        >
          <div
            className={`flex h-12 w-12 cursor-default items-center justify-center rounded-lg border border-white/20 bg-white/5 font-mono text-lg font-bold text-white shadow-lg transition-transform hover:scale-105`}
          >
            {item.key}
          </div>
          <div className="flex items-center gap-1 text-xs text-white/60">
            <item.icon
              className={`h-3 w-3 ${
                item.color === "green"
                  ? "text-green-500"
                  : item.color === "red"
                    ? "text-red-500"
                    : "text-yellow-500"
              }`}
            />
            <span>{item.label}</span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function SmartPlayIllustration() {
  return (
    <div className="px-4 py-4">
      {/* Waveform visualization */}
      <div className="relative h-12 overflow-hidden rounded-lg border border-white/10 bg-white/5">
        {/* Waveform bars */}
        <div className="absolute inset-0 flex items-center justify-around px-2">
          {[0.3, 0.5, 0.8, 0.4, 0.9, 0.6, 0.7, 0.5, 0.8, 0.4, 0.6, 0.9, 0.5, 0.7, 0.4].map(
            (height, i) => (
              <motion.div
                key={i}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 0.1 + i * 0.03 }}
                className="w-1.5 rounded-full bg-theme-primary/60"
                style={{ height: `${height * 100}%` }}
              />
            )
          )}
        </div>
        {/* Smart Play markers */}
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="absolute left-[20%] top-1 flex h-5 w-5 items-center justify-center rounded-full bg-theme-primary"
        >
          <Play className="h-2.5 w-2.5 fill-black text-black" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6 }}
          className="absolute left-[50%] top-1 flex h-5 w-5 items-center justify-center rounded-full bg-theme-primary"
        >
          <Play className="h-2.5 w-2.5 fill-black text-black" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7 }}
          className="absolute left-[80%] top-1 flex h-5 w-5 items-center justify-center rounded-full bg-theme-primary"
        >
          <Play className="h-2.5 w-2.5 fill-black text-black" />
        </motion.div>
      </div>
      {/* Navigation hint */}
      <div className="mt-3 flex items-center justify-center gap-4">
        <div className="flex items-center gap-1 text-xs text-white/50">
          <ChevronLeft className="h-4 w-4" />
          <span>Previous</span>
        </div>
        <div className="rounded-full bg-theme-primary/20 px-3 py-1 text-xs font-medium text-theme-primary">
          Press Space
        </div>
        <div className="flex items-center gap-1 text-xs text-white/50">
          <span>Next</span>
          <ChevronRight className="h-4 w-4" />
        </div>
      </div>
    </div>
  );
}

function WorkflowIllustration() {
  return (
    <div className="py-4">
      <div className="flex items-center justify-center gap-3">
        {/* Source folder */}
        <motion.div
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex flex-col items-center gap-1"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/5">
            <Folder className="h-6 w-6 text-white/60" />
          </div>
          <span className="text-xs text-white/50">Source</span>
        </motion.div>

        {/* Arrow */}
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 }}>
          <ArrowRight className="h-5 w-5 text-white/30" />
        </motion.div>

        {/* Track being reviewed */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: "spring" }}
          className="from-theme-primary/20 to-theme-primary/5 border-theme-primary/50 flex h-14 w-14 items-center justify-center rounded-xl border-2 bg-gradient-to-br"
        >
          <Music className="h-7 w-7 text-theme-primary" />
        </motion.div>

        {/* Arrow */}
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 }}>
          <ArrowRight className="h-5 w-5 text-white/30" />
        </motion.div>

        {/* Destination folder */}
        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="flex flex-col items-center gap-1"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-green-500/30 bg-green-500/10">
            <Heart className="h-6 w-6 text-green-500" />
          </div>
          <span className="text-xs text-white/50">Liked</span>
        </motion.div>
      </div>
      <p className="mt-3 text-center text-xs text-white/40">
        Optional: Set a destination or keep tracks in place
      </p>
    </div>
  );
}

const steps = [
  {
    icon: <Music className="h-8 w-8" />,
    title: "Welcome to Vibe Machine!",
    description:
      "Your DJ library cleaning assistant. Review tracks one by one and organize your music collection efficiently.",
    illustration: <WelcomeIllustration />,
  },
  {
    icon: <Keyboard className="h-8 w-8" />,
    title: "Keyboard First",
    description: "Use keyboard shortcuts for lightning-fast decisions. No mouse needed!",
    illustration: <KeyboardIllustration />,
  },
  {
    icon: <Zap className="h-8 w-8" />,
    title: "Smart Play",
    description:
      "Preview key moments of each track. Jump between intro, drop, and outro automatically.",
    illustration: <SmartPlayIllustration />,
  },
  {
    icon: <FolderInput className="h-8 w-8" />,
    title: "Flexible Workflow",
    description: "Move liked tracks to a destination folder, or mark them in place. Your choice!",
    illustration: <WorkflowIllustration />,
  },
];

export function WelcomeModal() {
  const { isWelcome, welcomeStep, nextStep, skip } = useOnboardingMachine();
  const [isMounted, setIsMounted] = useState(false);

  // Wait for client-side hydration before rendering to avoid SSR mismatch
  useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  if (!isMounted || !isWelcome) return null;

  const currentStep = steps[welcomeStep - 1];
  const isLastStep = welcomeStep === steps.length;

  if (!currentStep) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="mx-4 w-full max-w-md rounded-xl border bg-theme-card p-8 shadow-2xl border-theme"
        >
          {/* Step indicator */}
          <div className="mb-6 flex justify-center gap-2">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-2 w-2 rounded-full transition-colors ${
                  i + 1 === welcomeStep ? "bg-theme-primary-solid" : "bg-white/20"
                }`}
              />
            ))}
          </div>

          {/* Content */}
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-theme-primary/20 text-theme-primary">
              {currentStep.icon}
            </div>
            <h2 className="mb-2 text-xl font-bold text-white">{currentStep.title}</h2>
            <p className="text-sm text-white/60">{currentStep.description}</p>
          </div>

          {/* Illustration */}
          <div className="mb-6 overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
            {currentStep.illustration}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={skip}
              className="flex-1 rounded-lg border px-4 py-2 text-theme-muted transition-colors border-theme hover:bg-white/5"
            >
              Skip
            </button>
            <button
              onClick={nextStep}
              className="flex-1 rounded-lg px-4 py-2 font-semibold text-black transition-opacity bg-theme-primary-solid hover:opacity-90"
            >
              {isLastStep ? "Get Started" : "Next"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
