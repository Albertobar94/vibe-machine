"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Music,
  Keyboard,
  Zap,
  FolderInput,
  ThumbsUp,
  Trash2,
  SkipForward,
  Play,
  ChevronRight,
  ChevronLeft,
  Folder,
  ArrowRight,
  Heart,
} from "lucide-react";
import { useOnboardingMachine } from "../hooks/useOnboardingMachine";

// Visual illustration components for each step
function WelcomeIllustration() {
  return (
    <div className="flex items-center justify-center gap-3 py-4">
      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
        className="w-14 h-14 rounded-xl bg-gradient-to-br from-green-500/20 to-green-500/5 border border-green-500/30 flex items-center justify-center"
      >
        <ThumbsUp className="w-7 h-7 text-green-500" />
      </motion.div>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
        className="w-16 h-16 rounded-2xl bg-gradient-to-br from-theme-primary/30 to-theme-primary/10 border border-theme-primary/40 flex items-center justify-center shadow-lg shadow-theme-primary/20"
      >
        <Music className="w-8 h-8 text-theme-primary" />
      </motion.div>
      <motion.div
        initial={{ scale: 0, rotate: 180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 200 }}
        className="w-14 h-14 rounded-xl bg-gradient-to-br from-red-500/20 to-red-500/5 border border-red-500/30 flex items-center justify-center"
      >
        <Trash2 className="w-7 h-7 text-red-500" />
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
            className={`w-12 h-12 rounded-lg bg-white/5 border border-white/20 flex items-center justify-center font-mono font-bold text-lg text-white shadow-lg hover:scale-105 transition-transform cursor-default`}
          >
            {item.key}
          </div>
          <div className="flex items-center gap-1 text-xs text-white/60">
            <item.icon
              className={`w-3 h-3 ${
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
    <div className="py-4 px-4">
      {/* Waveform visualization */}
      <div className="relative h-12 bg-white/5 rounded-lg overflow-hidden border border-white/10">
        {/* Waveform bars */}
        <div className="absolute inset-0 flex items-center justify-around px-2">
          {[0.3, 0.5, 0.8, 0.4, 0.9, 0.6, 0.7, 0.5, 0.8, 0.4, 0.6, 0.9, 0.5, 0.7, 0.4].map(
            (height, i) => (
              <motion.div
                key={i}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 0.1 + i * 0.03 }}
                className="w-1.5 bg-theme-primary/60 rounded-full"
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
          className="absolute top-1 left-[20%] w-5 h-5 rounded-full bg-theme-primary flex items-center justify-center"
        >
          <Play className="w-2.5 h-2.5 text-black fill-black" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6 }}
          className="absolute top-1 left-[50%] w-5 h-5 rounded-full bg-theme-primary flex items-center justify-center"
        >
          <Play className="w-2.5 h-2.5 text-black fill-black" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7 }}
          className="absolute top-1 left-[80%] w-5 h-5 rounded-full bg-theme-primary flex items-center justify-center"
        >
          <Play className="w-2.5 h-2.5 text-black fill-black" />
        </motion.div>
      </div>
      {/* Navigation hint */}
      <div className="flex items-center justify-center gap-4 mt-3">
        <div className="flex items-center gap-1 text-xs text-white/50">
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </div>
        <div className="px-3 py-1 rounded-full bg-theme-primary/20 text-theme-primary text-xs font-medium">
          Press Space
        </div>
        <div className="flex items-center gap-1 text-xs text-white/50">
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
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
          <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/20 flex items-center justify-center">
            <Folder className="w-6 h-6 text-white/60" />
          </div>
          <span className="text-xs text-white/50">Source</span>
        </motion.div>

        {/* Arrow */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.4 }}
        >
          <ArrowRight className="w-5 h-5 text-white/30" />
        </motion.div>

        {/* Track being reviewed */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: "spring" }}
          className="w-14 h-14 rounded-xl bg-gradient-to-br from-theme-primary/20 to-theme-primary/5 border-2 border-theme-primary/50 flex items-center justify-center"
        >
          <Music className="w-7 h-7 text-theme-primary" />
        </motion.div>

        {/* Arrow */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.6 }}
        >
          <ArrowRight className="w-5 h-5 text-white/30" />
        </motion.div>

        {/* Destination folder */}
        <motion.div
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-12 h-12 rounded-xl bg-green-500/10 border border-green-500/30 flex items-center justify-center">
            <Heart className="w-6 h-6 text-green-500" />
          </div>
          <span className="text-xs text-white/50">Liked</span>
        </motion.div>
      </div>
      <p className="text-center text-xs text-white/40 mt-3">
        Optional: Set a destination or keep tracks in place
      </p>
    </div>
  );
}

const steps = [
  {
    icon: <Music className="w-8 h-8" />,
    title: "Welcome to Vibe Machine!",
    description:
      "Your DJ library cleaning assistant. Review tracks one by one and organize your music collection efficiently.",
    illustration: <WelcomeIllustration />,
  },
  {
    icon: <Keyboard className="w-8 h-8" />,
    title: "Keyboard First",
    description:
      "Use keyboard shortcuts for lightning-fast decisions. No mouse needed!",
    illustration: <KeyboardIllustration />,
  },
  {
    icon: <Zap className="w-8 h-8" />,
    title: "Smart Play",
    description:
      "Preview key moments of each track. Jump between intro, drop, and outro automatically.",
    illustration: <SmartPlayIllustration />,
  },
  {
    icon: <FolderInput className="w-8 h-8" />,
    title: "Flexible Workflow",
    description:
      "Move liked tracks to a destination folder, or mark them in place. Your choice!",
    illustration: <WorkflowIllustration />,
  },
];

export function WelcomeModal() {
  const { isWelcome, welcomeStep, nextStep, skip } = useOnboardingMachine();

  if (!isWelcome) return null;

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
          className="bg-theme-card border border-theme rounded-xl p-8 max-w-md w-full mx-4 shadow-2xl"
        >
          {/* Step indicator */}
          <div className="flex justify-center gap-2 mb-6">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`w-2 h-2 rounded-full transition-colors ${
                  i + 1 === welcomeStep ? "bg-theme-primary-solid" : "bg-white/20"
                }`}
              />
            ))}
          </div>

          {/* Content */}
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-full bg-theme-primary/20 flex items-center justify-center mx-auto mb-3 text-theme-primary">
              {currentStep.icon}
            </div>
            <h2 className="text-xl font-bold text-white mb-2">{currentStep.title}</h2>
            <p className="text-white/60 text-sm">{currentStep.description}</p>
          </div>

          {/* Illustration */}
          <div className="mb-6 rounded-xl bg-white/[0.03] border border-white/10 overflow-hidden">
            {currentStep.illustration}
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={skip}
              className="flex-1 px-4 py-2 rounded-lg border border-theme text-theme-muted hover:bg-white/5 transition-colors"
            >
              Skip
            </button>
            <button
              onClick={nextStep}
              className="flex-1 px-4 py-2 rounded-lg bg-theme-primary-solid text-black font-semibold hover:opacity-90 transition-opacity"
            >
              {isLastStep ? "Get Started" : "Next"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
