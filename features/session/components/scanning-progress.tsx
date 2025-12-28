"use client";

import { motion } from "framer-motion";
import { Disc } from "lucide-react";

export function ScanningProgress() {
  return (
    <div className="flex min-h-[720px] flex-col items-center justify-center py-16">
      <div className="relative mb-8">
        {/* Spinning outer ring */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          className="border-r-theme-primary/50 h-24 w-24 rounded-full border-2 border-white/10 border-t-theme-primary"
        />

        {/* Inner pulse */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            animate={{
              scale: [1, 1.1, 1],
              opacity: [0.5, 1, 0.5],
            }}
            transition={{ duration: 2, repeat: Infinity }}
            className="flex h-16 w-16 items-center justify-center rounded-full bg-theme-primary/10"
          >
            <Disc className="h-8 w-8 text-theme-primary" />
          </motion.div>
        </div>
      </div>

      <motion.h3
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-2 text-xl font-bold text-theme"
      >
        Initializing Session
      </motion.h3>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex items-center gap-2 font-mono text-sm text-theme-muted"
      >
        <span className="h-2 w-2 animate-pulse rounded-full bg-theme-primary" />
        Analyzing audio features...
      </motion.p>
    </div>
  );
}
