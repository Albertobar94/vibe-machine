# Vibe Machine

A fast, keyboard-driven desktop app for DJs and producers to triage huge, messy music libraries — decide keep/trash/artwork for every track in seconds, with zero perceptible lag between tracks.

![Tauri](https://img.shields.io/badge/Made%20with-Tauri-FFC131?style=for-the-badge&logo=tauri)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

![Vibe Machine screenshot](docs/screenshots/player.png)

## The Problem

If you produce or DJ, you know the drill: a folder of 300+ bounces, downloads, and "IDEA - Tech House (v7 FINAL final).mp3" files that nobody has had time to sort. Doing this in a file explorer means alt-tabbing between a media player and Finder/Explorer for every single track — slow, error-prone, and it kills momentum.

Vibe Machine turns that chore into a single-key-per-decision flow: it plays the track, shows its metadata and waveform, and lets you like, dislike, skip, or edit it without ever touching the mouse. The next track is already loaded and crossfading in before you've finished pressing the key.

## Features

- **Instant track switching** — dual audio elements (A/B) are prefetched and crossfaded, so keydown-to-next-track-playing is 6–17ms, not the 200–300ms of a naive "load on demand" implementation
- **Smart Play** — auto-navigates through a track's musical sections (intro, drop, breakdown, etc.) instead of playing it start to finish
- **Keyboard-first workflow** — every action (like, dislike, skip, replay, remove artwork, edit) is a single keypress; the mouse is optional
- **Waveform + cue points** — visual playback position and section markers, not just a progress bar
- **Metadata & artwork inline** — reads embedded tags and album art directly from the file, no external lookups
- **Genre editing** — fix or tag genre metadata without leaving the flow
- **Session history** — tracks you've already reviewed are remembered so you never triage the same file twice
- **Flexible file actions** — move liked tracks to a destination folder, send disliked ones to the system trash, or leave everything in place and just tag artwork/genre
- **Session stats** — live like/dislike counters and a summary screen at the end of a session

## Architecture

Vibe Machine is a Tauri app: a Next.js/React frontend for UI and a Rust backend for anything that touches the filesystem, audio metadata, or a database. The two communicate over Tauri's IPC bridge (`lib/tauri.ts` on the frontend, `#[tauri::command]` handlers in `src-tauri/src/`).

```
┌─────────────────────────────────────────────────────────┐
│                     SESSION LAYER (XState)               │
│  appMachine — session flow: setup → scanning → playing   │
│  → summary. Owns the track list and session stats.       │
└──────────────────────────┬────────────────────────────────┘
                           │ tracks + session state
┌──────────────────────────▼────────────────────────────────┐
│                    PLAYER LAYER (React state)              │
│  PlayerInterface — current index, metadata, audio refs,    │
│  Smart Play coordination, file-op queue                    │
└──────────────────────────┬────────────────────────────────┘
                           │ props down, events up
┌──────────────────────────▼────────────────────────────────┐
│                        UI LAYER                             │
│  TrackDisplay · ControlButtons · SeekableProgress ·         │
│  CuePoints · StatsBar · OperationQueueIndicator             │
└─────────────────────────────────────────────────────────────┘
                           │ Tauri IPC
┌──────────────────────────▼────────────────────────────────┐
│                    RUST BACKEND (src-tauri)                 │
│  audio.rs — metadata & artwork extraction (audiotags)       │
│  file_ops.rs — move / trash / artwork removal               │
│  smart_play.rs — section detection                          │
│  prefetch.rs / cache.rs — background loading, LRU cache     │
│  database.rs / history.rs — local history & liked tracks     │
│  telemetry.rs — structured logging + optional Sentry         │
└───────────────────────────────────────────────────────────┘
```

**Design principles** (see [ARCHITECTURE.md](./ARCHITECTURE.md) for the full writeup):

1. **Performance first** — everything the UI needs on keydown must already be loaded; file I/O and non-critical work happen before (prefetch) or after (deferred) the keypress, never during it
2. **Simple state for simple data** — React `useState` for linear things like `currentIndex`; XState only for genuinely branching workflows (session flow, Smart Play navigation)
3. **Complexity only when it earns its keep** — the dual-audio-element crossfade pattern is more code than a single `<audio>` tag, but it's what makes instant switching possible
4. **No custom code where a library already does it** — Framer Motion for animation, shadcn/ui + Radix for components, XState for state machines

**Performance target:** < 200ms from keydown to new audio playing, new artwork rendered, and animations complete. **Actual: 6–17ms** on the prefetched path.

## Tech Stack

| Layer          | Tools                                                                        |
| -------------- | ---------------------------------------------------------------------------- |
| Frontend       | Next.js 15 (App Router), React 18, TypeScript                                |
| State          | XState 5 (session/Smart Play), React state (player), Zustand (user settings) |
| UI             | Tailwind CSS, shadcn/ui, Radix UI, Framer Motion, Lucide icons               |
| Desktop shell  | Tauri 1.5 (Rust)                                                             |
| Audio metadata | `audiotags` (Rust)                                                           |
| Observability  | Pino (structured logs), Sentry (optional, off by default)                    |
| Testing        | Vitest + React Testing Library (unit/component), Playwright (E2E)            |

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18+
- [pnpm](https://pnpm.io/) v8+ — `npm install -g pnpm`
- [Rust](https://rustup.rs/) (latest stable)
- [Tauri prerequisites](https://tauri.app/v1/guides/getting-started/prerequisites) for your OS

First time setting up Rust/Tauri? See [`docs/QUICKSTART.md`](docs/QUICKSTART.md).

### Install & run

```bash
git clone https://github.com/Albertobar94/crate-digger.git
cd crate-digger
pnpm install
pnpm tauri:dev
```

First build compiles the Rust backend (5–10 min); subsequent runs are fast.

### Build for production

```bash
pnpm tauri:build
```

Bundled apps land in `src-tauri/target/release/bundle/`.

### Frontend-only dev (no Tauri)

```bash
pnpm dev   # http://127.0.0.1:3001 — UI only, no backend commands
```

## Usage

1. **Select a source folder** — where your unsorted tracks live
2. **Select a destination folder** (optional) — where liked tracks get moved; leave empty to keep files in place and just tag them
3. **Pick a mode** — sorted (alphabetical) or shuffle
4. **Review** — the app plays each track; make a decision with the keyboard

### Keyboard shortcuts

| Key       | Action                                                           |
| --------- | ---------------------------------------------------------------- |
| `Space`   | Play / pause                                                     |
| `A`       | Like (move to destination, or mark liked in place)               |
| `D`       | Dislike (move to trash)                                          |
| `S`       | Skip (no action)                                                 |
| `X`       | Remove embedded artwork                                          |
| `E`       | Edit track (when an edit folder is configured)                   |
| `G`       | Open genre editor                                                |
| `R`       | Replay current section (Smart Play active only)                  |
| `Q`       | Quit session                                                     |
| `←` / `→` | Previous/next Smart Play section, or seek ±5s in normal playback |

## Project Structure

```
crate-digger/
├── app/                     # Next.js App Router pages
├── components/              # Shared/top-level React components
├── features/
│   ├── player/               # Track playback, Smart Play, controllers
│   ├── session/               # Session flow (XState appMachine)
│   └── settings/              # User settings UI
├── lib/                     # Tauri IPC wrapper, keyboard handling, utilities
├── src-tauri/
│   └── src/
│       ├── main.rs           # Tauri entry point, command registration
│       ├── audio.rs          # Metadata & artwork extraction
│       ├── file_ops.rs       # Move / trash / artwork removal
│       ├── smart_play.rs     # Section detection
│       ├── prefetch.rs       # Background track prefetching
│       ├── cache.rs          # LRU audio cache
│       ├── database.rs       # Local history/liked-track storage
│       └── telemetry.rs      # Logging + optional Sentry
├── e2e/                     # Playwright end-to-end tests
├── __tests__/                # Unit/component tests
└── docs/                    # Architecture, contributing, design system, troubleshooting
```

## Configuration

Runtime history/cache lives at `~/.vibe_machine/` (not in the repo):

- `liked_history.json` — tracks already reviewed, so they're skipped on future scans

Optional Sentry telemetry is configured via environment variables — see [`.env.example`](.env.example). The app runs fully offline with no telemetry if these are unset.

## Testing

```bash
pnpm test           # unit/component tests (Vitest)
pnpm test:e2e       # end-to-end tests (Playwright)
pnpm check          # lint + format + build + unit + e2e, in that order
```

## Contributing

Contributions are welcome. See [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) for the development setup, project conventions, and PR guidelines. Please open an issue before starting significant work so we can discuss the approach.

## License

[MIT](./LICENSE) — free to use for personal or commercial purposes.

## Acknowledgments

Originally a Python script (`vibe_machine.py`), rebuilt as a native-feeling desktop app with Tauri, Next.js, and Rust for real-time performance.
