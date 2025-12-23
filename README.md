# 🎵 Vibe Machine

A modern, gamified DJ tool to clean your music library with style!

![Vibe Machine](https://img.shields.io/badge/Made%20with-Tauri-FFC131?style=for-the-badge&logo=tauri)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)

## ✨ Features

- 🎧 **Interactive Audio Previews** - Listen to tracks before deciding
- 🎨 **Beautiful UI** - Modern, dark-themed interface with smooth animations
- 🖼️ **Artwork Display** - View album art inline
- 📊 **Session Stats** - Track your progress with live statistics
- 🎲 **Shuffle Mode** - Randomize your listening session
- 💾 **Smart History** - Never review the same track twice
- 🎯 **Quick Decisions** - Keyboard shortcuts for instant actions
- 📁 **Flexible Organization** - Move tracks or keep them in place

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- [pnpm](https://pnpm.io/) (v8 or higher) - `npm install -g pnpm`
- [Rust](https://rustup.rs/) (latest stable) - See `INSTALL_RUST.md` for setup
- [Tauri Prerequisites](https://tauri.app/v1/guides/getting-started/prerequisites)

**⚠️ First time? See [INSTALL_RUST.md](INSTALL_RUST.md) for complete setup instructions!**

### Installation

1. **Clone the repository**

   ```bash
   git clone <your-repo>
   cd VibeMachine
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Run in development mode**

   ```bash
   pnpm tauri:dev
   ```

4. **Build for production**
   ```bash
   pnpm tauri:build
   ```

## 🎮 How to Use

1. **Select Source Folder** - Choose the folder containing your music files
2. **Select Destination** (Optional) - Where to move liked tracks, or leave empty to keep in place
3. **Choose Mode** - Sorted (alphabetical) or Shuffle (random)
4. **Start Session** - Begin reviewing your tracks!

### Keyboard Controls

During playback, use these shortcuts:

- `A` - Like and keep artwork (move to destination)
- `L` - Like without artwork (move to destination)
- `K` - Keep in place (mark as liked)
- `X` - Keep in place, remove artwork
- `D` - Dislike (move to trash)
- `S` - Skip (no action)
- `R` - Replay current track
- `Q` - Quit session

## 🏗️ Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **UI**: Tailwind CSS, shadcn/ui, Framer Motion
- **Desktop**: Tauri (Rust)
- **Audio**: Native audio playback
- **Metadata**: audiotags (Rust crate)

## 📁 Project Structure

```
VibeMachine/
├── app/                    # Next.js app router
├── components/             # React components
│   ├── ui/                # shadcn/ui components
│   ├── folder-selector.tsx
│   ├── player-interface.tsx
│   ├── track-display.tsx
│   ├── control-buttons.tsx
│   ├── stats-bar.tsx
│   └── session-summary.tsx
├── lib/                   # Utilities
│   ├── tauri.ts          # Tauri API wrapper
│   └── utils.ts          # Helper functions
├── src-tauri/            # Tauri/Rust backend
│   └── src/
│       ├── main.rs       # Entry point
│       ├── audio.rs      # Metadata & artwork
│       ├── history.rs    # Track history
│       └── file_ops.rs   # File operations
└── public/               # Static assets
```

## 🎨 Design Philosophy

- **Simple**: Intuitive interface, minimal learning curve
- **Gamified**: Make cleaning your library fun with stats and smooth animations
- **Elegant**: Modern design with attention to detail
- **Readable**: Clear visual hierarchy and helpful indicators

## 🔧 Configuration

History and cache are stored in `~/.vibe_machine/`:

- `liked_history.json` - Tracks you've already liked

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🙏 Acknowledgments

Based on the original Python script `vibe_machine.py` - rebuilt as a modern desktop app with Tauri and Next.js.

---

Made with ❤️ for DJs and music enthusiasts
