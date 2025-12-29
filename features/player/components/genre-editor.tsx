"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useCallback, useEffect } from "react";

import { Combobox } from "@/components/ui/combobox";
import { BEATPORT_GENRES, searchGenres } from "@/lib/genres";

interface GenreEditorProps {
  currentGenre: string | undefined;
  onGenreChange: (genre: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function GenreEditor({ currentGenre, onGenreChange, isOpen, onClose }: GenreEditorProps) {
  // Handle keyboard events - intercept before player shortcuts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Only intercept Escape at this level
      // Other keys handled by Combobox
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    // Use capture phase to intercept before player shortcuts
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, onClose]);

  const handleSelect = useCallback(
    (genre: string) => {
      onGenreChange(genre);
      onClose();
    },
    [onGenreChange, onClose]
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.1 }}
          className="absolute left-0 top-full z-50 mt-2 w-72 rounded-lg border border-white/10 bg-[#0a0a0a] p-3 shadow-xl"
        >
          {/* Header */}
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium text-white">Edit Genre</span>
            <button onClick={onClose} className="rounded-sm p-1 hover:bg-white/10">
              <X size={14} />
            </button>
          </div>

          {/* Combobox */}
          <Combobox
            value={currentGenre || ""}
            onChange={handleSelect}
            options={BEATPORT_GENRES}
            onSearch={searchGenres}
            placeholder="Select genre..."
            searchPlaceholder="Search genres..."
            emptyMessage="No matching genres"
            autoFocus
          />

          {/* Hint */}
          <p className="mt-2 text-[10px] text-gray-500">Press Enter to confirm, Esc to cancel</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
