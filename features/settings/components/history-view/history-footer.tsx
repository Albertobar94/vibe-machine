"use client";

import { Check, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface HistoryFooterProps {
  filteredCount: number;
  totalCount: number;
  confirmClear: boolean;
  onConfirmClearChange: (confirm: boolean) => void;
  onClear: () => void;
}

export function HistoryFooter({
  filteredCount,
  totalCount,
  confirmClear,
  onConfirmClearChange,
  onClear,
}: HistoryFooterProps) {
  return (
    <footer className="flex flex-shrink-0 items-center justify-between border-t p-4 border-theme">
      <p className="text-xs text-theme-muted">
        {filteredCount} of {totalCount} tracks
      </p>
      {confirmClear ? (
        <div className="flex items-center gap-2">
          <span className="text-xs text-theme-muted">Clear all history?</span>
          <Button size="sm" onClick={onClear} className="bg-red-500 text-white hover:bg-red-600">
            <Check className="mr-1 h-4 w-4" />
            Confirm
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onConfirmClearChange(false)}>
            Cancel
          </Button>
        </div>
      ) : (
        <Button
          size="sm"
          variant="outline"
          onClick={() => onConfirmClearChange(true)}
          className="border-red-400/30 text-red-400 hover:bg-red-500/10"
          disabled={totalCount === 0}
        >
          <Trash2 className="mr-1 h-4 w-4" />
          Clear History
        </Button>
      )}
    </footer>
  );
}
