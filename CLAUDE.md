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

## Core Development Philosophies

When working on this project, follow these principles:

1. **Performance First** - Have everything READY BEFORE keydown. Do non-critical operations AFTER UI, Audio, and Animations have updated.

2. **Leverage Existing Libraries** - Use the least amount of custom code possible. Leverage existing libraries when they reduce lines of code, improve developer experience, ease of maintenance, AND improve performance.

3. **Use Established Patterns** - Maintain coherence by using Framer Motion, Tailwind, shadcn/ui, Tauri, Next.js, and React. Do NOT fall back to CSS when Framer Motion is the standard.

4. **XState for State Management** - XState is already in the project - USE IT. Don't create parallel useState patterns. All player and prefetch state belongs in XState context.

5. **Complexity When Justified** - Complexity is allowed when critical to the goal. The dual audio element (A/B) pattern is brilliant because it enables instant crossfade with preloaded audio. Performance and UX justify the complexity.

6. **Audio Engineering Best Practices** - Apps like Spotify use prefetching, crossfades, and preloaded buffers for seamless transitions. This is the standard we're targeting.

### Performance Model

The main thread's only job on keydown is to **swap pre-loaded state** and **trigger animations**. Everything else happens before (preloading) or after (file operations).

**Target:** < 200ms from keydown to new audio playing, new artwork displayed, and animations complete. **Actual:** 6-17ms achieved.

**Thread Priority:**

1. Framer Motion animations (exit/enter transitions)
2. Audio crossfade (RAF-based volume transitions)
3. React state updates (trigger re-renders)

**Everything else is offloaded:**

- Metadata fetch → Background (before keydown)
- Artwork fetch → Background (before keydown)
- Audio buffering → Hidden element (before keydown)
- File operations → Deferred (after animations)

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

### State Management with XState

The app uses XState machines for all complex state:

- **`appMachine.ts`** - Session-level state (tracks array, scanning, session stats)
- **`playerMachine.ts`** - Player state (current track, prefetch state, Smart Play, audio element switching)

**Critical: Track State Ownership**

- Tracks array lives in `appMachine.ts` context (filled by `SCAN_SUCCESS`)
- Passed from `page.tsx` → `PlayerInterface` → `usePlayerMachine` as `initialTracks` prop
- `playerMachine` receives tracks via `input: { tracks }` in `useMachine`

**Critical: Smart Play Integration**

- The codebase uses a **preset-based Smart Play system** (`SmartPlayPreset[]`) in `playerMachine.ts`
- The `profile.smartPlay` in `lib/store.tsx` provides default values only
- **Always use `state.context.smartPlay.activePreset`** for runtime Smart Play operations
- Do NOT use `profile.smartPlay` directly in player logic - it's for settings UI only

### Instant Track Switching Architecture

The player uses a dual audio element (A/B) pattern with prefetching:

1. **Background Prefetch** - While user listens to track N, the system prefetches:
   - Track N+1 metadata (via Tauri IPC)
   - Track N+1 artwork (converted to Blob URL)
   - Track N+1 audio (loaded into hidden audio element)
   - Smart Play first timestamp (pre-calculated from activePreset)

2. **Instant Swap** - On keydown, the system:
   - Triggers 100ms audio crossfade (RAF, non-blocking)
   - Swaps prefetched → current in XState (synchronous, <1ms)
   - Plays preloaded audio (already buffered, starts in 6-17ms)
   - Triggers React re-render for UI animations

3. **Deferred Operations** - After UI updates, the system:
   - Executes file operations (move/trash) via setTimeout(0)
   - Prefetches next track (N+2)
   - Revokes old Blob URLs

This achieves 6-17ms audio start time (50x better than 200ms target).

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

- `lib/keyboard.ts` - Keyboard shortcut handling (uses keydown, not keyup, for instant response)
- `lib/operation-queue.ts` - Queues file operations for async processing
- `lib/themes.ts` - Theme configuration
- `lib/folder-history.ts` - Recently used folders
- `lib/store.tsx` - Zustand store for user profile/settings (NOT for player state)

### Key Implementation Patterns

**Keyboard Handling:**

- Use `keydown` events (not `keyup`) for instant response
- Track pressed keys in a Set to prevent repeat fires when held
- Export `lastKeydownTime` for performance measurement
- Use capture phase (`addEventListener(..., true)`) for priority handling

**Audio Crossfading:**

- Use `requestAnimationFrame` for smooth volume transitions
- Never block the main thread with audio operations
- Dual audio elements (A/B pattern) enable seamless switching
- Pre-seek hidden audio to Smart Play position during prefetch

**Animations:**

- Always use Framer Motion for consistency
- Use GPU-accelerated properties (`transform`, `opacity`)
- Exit animations: 50ms (fast departure)
- Enter animations: 150ms (graceful arrival)
- Set `willChange: "transform, opacity"` for optimal performance

**Blob URLs:**

- Convert base64 artwork to Blob URLs for better performance
- Store Blob URLs in XState context
- Revoke old Blob URLs when tracks change to prevent memory leaks

**Code Style:**

- Flatten nested conditions using guard clauses and early returns
- Use ternary operators for simple conditionals
- Use `&&` short-circuit for conditional side effects
- Single-level if statements are acceptable

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS
- **State Management**: XState 5 (state machines for player and app logic)
- **Desktop**: Tauri 1.5 (Rust)
- **UI Components**: shadcn/ui, Radix UI, Framer Motion, Lucide icons
- **Audio Metadata**: audiotags (Rust), mp3-metadata (Rust)
- **User Settings**: Zustand (profile/settings store only)

## File Handling

Supported audio formats: MP3, FLAC, AIFF, WAV, M4A. The app can:

- Move files to destination folder
- Send files to system trash
- Remove embedded artwork from files
- Track previously processed files to avoid re-review
