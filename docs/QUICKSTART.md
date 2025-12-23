# Quick Start Guide

Get Vibe Machine running in 5 minutes.

## Prerequisites

```bash
node --version    # v18+
pnpm --version    # v8+
rustc --version   # latest stable
```

**Install if missing:**

- Node.js: https://nodejs.org/
- pnpm: `npm install -g pnpm`
- Rust: `brew install rust` (macOS) or https://rustup.rs/

**macOS only:**

```bash
xcode-select --install
```

## Installation

```bash
cd VibeMachine
pnpm install
pnpm tauri:dev
```

First build takes 5-10 minutes (Rust compilation). Subsequent runs are fast.

## Keyboard Shortcuts

| Key     | Action                         |
| ------- | ------------------------------ |
| `K`     | Keep/Like track                |
| `A`     | Like + keep artwork            |
| `L`     | Like + remove artwork          |
| `X`     | Keep in place + remove artwork |
| `D`     | Dislike (move to trash)        |
| `S`     | Skip                           |
| `R`     | Replay                         |
| `Q`     | Quit session                   |
| `Space` | Play/Pause                     |
| `←/→`   | Seek backward/forward          |

## Workflow

1. **Select Source** - Folder with music files
2. **Select Destination** (optional) - Where liked tracks go
3. **Start Session** - App scans for audio files
4. **Make Decisions** - Use keyboard shortcuts
5. **View Summary** - See session statistics

## Common Workflows

**Clean new downloads:**

```
Source: ~/Downloads/Music
Destination: ~/Music/Library
→ Liked tracks move to library
```

**Audit existing library:**

```
Source: ~/Music/Library
Destination: (none)
→ Disliked tracks go to _trash subfolder
```

## Troubleshooting

**App won't start:**

```bash
rm -rf node_modules .next pnpm-lock.yaml
pnpm install
pnpm tauri:dev
```

**Rust build errors:**

```bash
rustup update
cd src-tauri && cargo clean && cd ..
pnpm tauri:dev
```

**EPERM error on macOS:**

- System Settings → Network → Firewall
- Allow Node.js incoming connections
- Or use production build: `pnpm tauri:build`

**No audio files found:**

- Supported: MP3, WAV, M4A, FLAC, AIFF
- Files in `_trash` are excluded
- Previously liked files are skipped

## Building for Distribution

```bash
pnpm tauri:build

# Output locations:
# macOS: src-tauri/target/release/bundle/macos/
# Windows: src-tauri/target/release/bundle/msi/
# Linux: src-tauri/target/release/bundle/deb/
```

## More Info

- [ARCHITECTURE.md](./ARCHITECTURE.md) - Technical details
- [CONTRIBUTING.md](./CONTRIBUTING.md) - Development guide
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) - UI patterns
