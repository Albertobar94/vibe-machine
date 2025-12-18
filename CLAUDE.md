# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Vibe Machine is a desktop DJ tool for cleaning music libraries. It's a Tauri app with a Next.js frontend and Rust backend.

## Development Commands

```bash
# Install dependencies
pnpm install

# Development (runs both Next.js and Tauri)
pnpm tauri:dev

# Build for production
pnpm tauri:build

# Frontend only (for UI development without Tauri)
pnpm dev          # Starts on http://127.0.0.1:3001

# Lint
pnpm lint

# Clean
pnpm clean        # Remove node_modules and .next
pnpm clean:all    # Also remove pnpm-lock.yaml
```

## Architecture

### Frontend-Backend Communication

The app uses Tauri's IPC system. All backend calls go through `lib/tauri.ts` which wraps `@tauri-apps/api/tauri.invoke()`. The Rust backend exposes commands via `#[tauri::command]` macros.

**Key Tauri commands:**
- `scan_folder` - Scan directory for audio files, returns track paths
- `get_track_metadata` / `get_artwork` - Read audio metadata and embedded artwork
- `move_file` / `move_to_trash` - File operations with optional artwork removal
- `mark_liked` / `is_liked` - Track history management
- `batch_move_files` / `batch_trash_files` - Bulk operations

### Rust Backend (`src-tauri/src/`)

- `main.rs` - Tauri entry point, registers all commands
- `audio.rs` - Audio metadata extraction using `audiotags` crate
- `file_ops.rs` - File operations (move, trash, artwork removal)
- `history.rs` - JSON-based history storage in `~/.vibe_machine/`

### Frontend State Flow

The main page (`app/page.tsx`) manages three states:
1. **setup** - `FolderSelector` for choosing source/destination folders
2. **playing** - `PlayerInterface` for track review with keyboard controls
3. **summary** - `SessionSummary` showing session statistics

### UI Component Structure

- `player-interface.tsx` - Core playback UI, handles keyboard shortcuts
- `track-display.tsx` - Album artwork and track metadata display
- `control-buttons.tsx` - Action buttons (Like, Dislike, Skip, etc.)
- `keyboard-legend.tsx` - Keyboard shortcut reference
- `cue-points.tsx` - Audio waveform cue points
- `seekable-progress.tsx` - Audio progress bar with seeking
- `stats-bar.tsx` - Session statistics display
- `operation-queue-indicator.tsx` - Shows pending file operations

### Key Libraries

- `lib/keyboard.ts` - Keyboard shortcut handling
- `lib/operation-queue.ts` - Queues file operations for async processing
- `lib/themes.ts` - Theme configuration
- `lib/folder-history.ts` - Recently used folders

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS
- **Desktop**: Tauri 1.5 (Rust)
- **UI Components**: shadcn/ui, Radix UI, Framer Motion, Lucide icons
- **Audio Metadata**: audiotags (Rust), mp3-metadata (Rust)

## File Handling

Supported audio formats: MP3, FLAC, AIFF, WAV, M4A. The app can:
- Move files to destination folder
- Send files to system trash
- Remove embedded artwork from files
- Track previously processed files to avoid re-review
