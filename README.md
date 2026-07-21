# Vibe Machine

A keyboard-driven desktop app for DJs and producers who need to sort through hundreds of unsorted tracks — bounces, downloads, old crates — and decide what stays, what goes, and what needs cleanup. One keypress per decision, no lag between tracks.

![Tauri](https://img.shields.io/badge/Made%20with-Tauri-FFC131?style=for-the-badge&logo=tauri)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

![Vibe Machine screenshot](docs/screenshots/player.png)

## Why This Exists

Triaging a music library in Finder + a media player is miserable: open file, listen, alt-tab, drag to a folder, repeat 300 times. Most of the time is lost to context switching and waiting for files to load.

Vibe Machine collapses that loop into a single flow: the track plays immediately, its metadata, artwork, and waveform are on screen, and one keypress moves it, trashes it, or skips it — then the next track starts with no perceptible load time. A 300-track backlog becomes a focused session instead of an afternoon of drag-and-drop.

## Features

- **Fast track switching** — a Rust-side LRU cache holds up to 50 tracks (audio bytes, metadata, artwork) in memory, and a dedicated prefetch thread loads upcoming tracks in the background (batches of 5, up to 26 tracks ahead). By the time you decide on the current track, the next one is already in RAM and served to the player through a custom `asset://` protocol — no disk read on the critical path.
- **Smart Play** — instead of listening to a full 5-minute track, sample it: jump through configurable checkpoints (e.g. 7 sections × 8 seconds each) to hear the intro, build, and drop before deciding. Arrow keys move between sections.
- **Keyboard-first workflow** — like, dislike, skip, replay, remove artwork, edit genre: all single keypresses. The mouse is optional.
- **Waveform + seek** — a seekable waveform view of the track, with real peak data when available.
- **Metadata & artwork inline** — embedded tags and album art read directly from the file (MP3, FLAC, AIFF, WAV, M4A). No network lookups; fully offline.
- **Genre editing** — fix genre tags in place, written back to the file, without leaving the review flow.
- **Review history** — decisions are stored in a local SQLite database, so already-reviewed tracks are skipped on future scans. Never triage the same file twice.
- **Flexible file actions** — move liked tracks to a destination folder, send disliked ones to the system trash, or keep everything in place and just tag it.
- **Session stats** — live like/dislike/skip counters and a summary screen when you're done.

## How It Works

Vibe Machine is a Tauri app: Next.js/React frontend for the UI, Rust backend for everything touching the filesystem, audio metadata, and caching. They communicate over Tauri IPC (`lib/tauri.ts` wraps `invoke()`; commands are `#[tauri::command]` handlers in `src-tauri/src/`).

```
┌────────────────────────────────────────────────────────────┐
│                  SESSION LAYER (XState)                     │
│  appMachine — setup → scanning → playing → summary          │
│  Owns the track list and session stats                      │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│               CONTROLLER LAYER (React contexts)              │
│  TrackController · AudioController · SmartPlayController ·   │
│  DecisionController — navigation, playback, decisions        │
└──────────────────────────┬──────────────────────────────────┘
                           │ props down, events up
┌──────────────────────────▼──────────────────────────────────┐
│                        UI LAYER                              │
│  TrackDisplay · ControlButtons · SeekableProgress ·          │
│  GenreEditor · StatsBar · OperationQueueIndicator            │
└──────────────────────────┬──────────────────────────────────┘
                           │ Tauri IPC + asset:// protocol
┌──────────────────────────▼──────────────────────────────────┐
│                  RUST BACKEND (src-tauri)                    │
│  cache.rs — LRU cache (50 tracks: audio, metadata, artwork)  │
│  prefetch.rs — background prefetch thread (5-batch, +26)     │
│  asset_protocol.rs — serves cached audio/artwork to <audio>  │
│  audio.rs — tag & artwork extraction, genre writing          │
│  file_ops.rs — move / trash / artwork removal                │
│  smart_play.rs — checkpoint timestamp calculation            │
│  database.rs — SQLite review history (~/.vibe_machine)       │
│  telemetry.rs — structured logging + optional Sentry         │
└─────────────────────────────────────────────────────────────┘
```

### The performance path

The core design rule: **nothing loads on the critical path of a decision.**

1. While you listen to track N, the Rust prefetch thread loads tracks N+1…N+26 (in batches of 5) into the in-memory LRU cache — audio bytes, parsed metadata, artwork.
2. When you press a decision key, the frontend just swaps the `<audio>` source to an `asset://` URL. The custom protocol handler serves the bytes straight from the cache — no disk I/O, no metadata parsing.
3. File operations (move/trash) are queued and executed after the UI has already moved on to the next track.

Cache misses (e.g. jumping far ahead) fall back to loading from disk, which is still fast but noticeable — the cache and prefetcher exist to make that the rare case.

### Design principles

Full writeup in [ARCHITECTURE.md](./ARCHITECTURE.md):

1. **Nothing on the critical path** — prefetch before the keypress, defer file ops after it
2. **Simple state for simple data** — React state for counters and indexes; XState only for genuinely branching workflows (session flow)
3. **Libraries over custom code** — Framer Motion for animation, shadcn/ui + Radix for components, `lru` + `audiotags` + `rusqlite` on the Rust side

## Tech Stack

| Layer         | Tools                                                                   |
| ------------- | ----------------------------------------------------------------------- |
| Frontend      | Next.js 15 (App Router), React 18, TypeScript                           |
| State         | XState 5 (session flow), React contexts (player), Zustand (settings)    |
| UI            | Tailwind CSS, shadcn/ui, Radix UI, Framer Motion, Lucide icons          |
| Desktop shell | Tauri 1.5 (Rust)                                                        |
| Backend       | `lru` (cache), `audiotags` (tags), `rusqlite` (history)                 |
| Observability | Pino (frontend logs), tracing (Rust), Sentry (optional, off by default) |
| Testing       | Vitest + React Testing Library, Playwright (E2E), cargo test            |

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
4. **Review** — each track plays; decide with the keyboard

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
| `R`       | Replay current section (Smart Play only)                         |
| `←` / `→` | Previous/next Smart Play section, or seek ±5s in normal playback |

## Project Structure

```
crate-digger/
├── app/                     # Next.js App Router pages
├── components/              # Shared/top-level React components
├── features/
│   ├── player/               # Playback UI + controllers (track, audio, decision, Smart Play)
│   ├── session/               # Session flow (XState appMachine)
│   └── settings/              # Settings UI (Smart Play config, themes)
├── lib/                     # Tauri IPC wrapper, keyboard handling, utilities
├── src-tauri/src/            # Rust backend (see architecture diagram above)
├── e2e/                     # Playwright end-to-end tests
├── __tests__/                # Unit/component tests
└── docs/                    # Architecture, contributing, design system, troubleshooting
```

## Configuration

Runtime data lives at `~/.vibe_machine/` (never in the repo):

- `history.db` — SQLite database of reviewed/liked tracks (auto-migrates from the older `liked_history.json`)

Optional Sentry telemetry is configured via environment variables — see [`.env.example`](.env.example). With them unset, the app runs fully offline with no telemetry.

## Testing

```bash
pnpm test           # unit/component tests (Vitest)
pnpm test:e2e       # end-to-end tests (Playwright)
cd src-tauri && cargo test   # Rust backend tests
pnpm check          # lint + format + build + unit + e2e
```

## Contributing

Contributions are welcome. See [`docs/CONTRIBUTING.md`](docs/CONTRIBUTING.md) for setup, conventions, and PR guidelines. Please open an issue before starting significant work so we can discuss the approach.

## License

[MIT](./LICENSE) — free to use for personal or commercial purposes.

## Acknowledgments

Originally a Python script (`vibe_machine.py`), rebuilt as a desktop app with Tauri, Next.js, and Rust.
