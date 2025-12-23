# Architecture Documentation

## Overview

Vibe Machine is a desktop application built with **Tauri 1.5** (Rust backend) and **Next.js 14** (React frontend). This architecture provides native performance, small bundle size, and a modern web-based UI.

## Tech Stack

### Frontend

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Utility-first styling
- **XState** - State machines for complex flows
- **shadcn/ui** - Component library
- **Framer Motion** - Animations
- **Sonner** - Toast notifications

### Backend (Tauri/Rust)

- **Tauri 1.5** - Desktop app framework
- **audiotags** - Audio metadata reading
- **walkdir** - Directory traversal
- **serde** - Serialization
- **sha2** - File hashing

## Project Structure

```
VibeMachine/
├── app/                      # Next.js App Router
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main page (state router)
│
├── features/                 # Feature modules
│   ├── player/              # Audio playback
│   │   ├── components/      # TrackDisplay, ControlButtons, etc.
│   │   ├── machines/        # audioMachine, playerMachine
│   │   ├── hooks/           # usePlayerMachine
│   │   └── api/             # Tauri wrappers
│   │
│   ├── session/             # Session management
│   │   ├── components/      # FolderSelector, StatsBar, SessionSummary
│   │   ├── machines/        # appMachine
│   │   └── hooks/           # useAppMachine
│   │
│   ├── file-operations/     # File move/trash queue
│   │   ├── components/      # OperationQueueIndicator
│   │   ├── machines/        # operationQueueMachine
│   │   └── hooks/           # useOperationQueue
│   │
│   ├── onboarding/          # First-time user experience
│   │   ├── components/      # WelcomeModal, KeyboardHint
│   │   └── machines/        # onboardingMachine
│   │
│   └── settings/            # App settings
│       └── components/      # SettingsModal, HistoryView
│
├── components/               # Shared components
│   ├── ui/                  # shadcn/ui base components
│   ├── error-boundary.tsx   # Error handling
│   └── scanning-progress.tsx
│
├── lib/                     # Shared utilities
│   ├── tauri.ts            # Tauri command wrappers
│   ├── keyboard.ts         # Keyboard shortcuts
│   ├── themes.ts           # Theme definitions
│   ├── audio-analyzer.ts   # Waveform analysis
│   ├── store.tsx           # Global state (animations, theme)
│   ├── toast.ts            # Toast configuration
│   └── utils.ts            # Helpers
│
└── src-tauri/              # Rust backend
    └── src/
        ├── main.rs         # Entry point, command registration
        ├── audio.rs        # Metadata extraction
        ├── file_ops.rs     # File operations
        ├── history.rs      # Liked tracks history
        ├── database.rs     # SQLite storage
        └── errors.rs       # Error types
```

## State Management

### XState Machines

The app uses XState for predictable state management:

**appMachine** (Session Flow)

```
setup → scanning → playing → summary
         ↑                    ↓
         └────────────────────┘
```

**playerMachine** (Track Playback)

```
idle → loading → ready ⟷ playing
                   ↓
               deciding → (next track)
```

**operationQueueMachine** (File Operations)

```
idle ⟷ processing
        ↓
     (retry on failure)
```

**onboardingMachine** (First-time UX)

```
checkingStatus → showWelcome → touring → completed
```

### Global State (Zustand)

Lightweight global state for:

- Animation preferences
- Current theme
- Audio settings

## Data Flow

### Session Lifecycle

```
1. User selects folders
2. appMachine → scanning state
3. Rust scans folder, returns track list
4. appMachine → playing state
5. For each track:
   - Load metadata via Tauri
   - Display in TrackDisplay
   - User makes decision (keyboard/click)
   - Queue file operation
   - Advance to next track
6. appMachine → summary state
```

### File Operations Queue

```
User Decision
     ↓
operationQueueMachine.QUEUE_OPERATION
     ↓
Queue processes sequentially
     ↓
Tauri command (moveFile/moveToTrash)
     ↓
Success → remove from queue
Failure → retry up to 3x → mark failed
```

## Tauri Commands

All Rust commands are registered in `main.rs`:

| Command              | Description                  |
| -------------------- | ---------------------------- |
| `scan_folder`        | Find audio files recursively |
| `get_track_metadata` | Read ID3/Vorbis tags         |
| `get_artwork`        | Extract embedded album art   |
| `move_file`          | Move to destination folder   |
| `move_to_trash`      | Move to `_trash` subfolder   |
| `mark_liked`         | Add to history database      |
| `is_liked`           | Check if previously liked    |
| `batch_move_files`   | Bulk move operations         |
| `batch_trash_files`  | Bulk trash operations        |

## Audio Analysis

The frontend analyzes audio for waveform display:

```typescript
analyzeAudio(audioElement)
  → Fetch audio as ArrayBuffer
  → Decode with Web Audio API
  → Calculate peaks (200 segments)
  → Estimate frequency content per segment
  → Return { peaks, frequencyData, duration }
```

Frequency coloring (Rekordbox-style):

- Bass (20-250 Hz) → Red
- Mid-Low → Orange
- Mid → Yellow
- Mid-High → Green
- High (4000+ Hz) → Blue

## Theme System

Themes are defined in `lib/themes.ts` and applied via CSS custom properties:

```css
--theme-primary      /* Accent color */
--theme-primary-rgb  /* For opacity variants */
--theme-bg           /* Background */
--theme-text         /* Text color */
```

Available themes: Rave, Neon Pink, Electric Blue, Sunset, Toxic, Purple Haze, Monochrome

## History Tracking

Tracks are identified by hash (path + file size):

- Stored in `~/.vibe_machine/liked_history.json`
- Prevents re-processing of liked tracks
- Persists across sessions

## Development

```bash
pnpm install          # Install dependencies
pnpm tauri:dev        # Development with hot reload
pnpm tauri:build      # Production build
pnpm dev              # Frontend only (no Tauri)
```

## Adding Features

### New Frontend Feature

1. Create feature folder in `features/`
2. Add components, hooks, machines as needed
3. Export from feature's `index.ts`
4. Import in app components

### New Tauri Command

1. Add function in appropriate Rust module
2. Add `#[tauri::command]` attribute
3. Register in `main.rs` invoke_handler
4. Add TypeScript wrapper in `lib/tauri.ts`

## Performance

- **Lazy metadata loading** - Only load when track is displayed
- **Background file operations** - Don't block UI
- **Efficient waveform analysis** - O(n) frequency estimation
- **Native file operations** - Rust handles I/O
