# 🚀 Quick Start Guide

Get Vibe Machine running in 5 minutes!

## Prerequisites Check

Make sure you have these installed:

```bash
# Check Node.js (need v18+)
node --version

# Check pnpm (need v8+)
pnpm --version

# Check Rust (need latest stable)
rustc --version

# If missing, install from:
# Node.js: https://nodejs.org/
# pnpm: npm install -g pnpm
# Rust: brew install rust (or https://rustup.rs/)
```

## Installation

```bash
# 1. Navigate to project
cd VibeMachine

# 2. Install dependencies
pnpm install

# 3. Run the app
pnpm tauri:dev
```

That's it! The app should launch automatically.

## First Session

1. **Select Source Folder**
   - Click "Select folder..."
   - Choose a folder with music files
   - Tip: Start with a small folder (10-20 tracks) for testing

2. **Select Destination** (Optional)
   - Click second "Select folder..." button
   - Or leave empty to keep tracks in place

3. **Start Session**
   - Click "Start Vibe Session"
   - App will scan for audio files

4. **Make Decisions**
   - Use keyboard shortcuts:
     - `K` = Keep (like)
     - `D` = Dislike
     - `S` = Skip
     - `R` = Replay
     - `Q` = Quit

5. **View Results**
   - See your session statistics
   - Check destination folder for moved tracks
   - Review `_trash` folder for disliked tracks

## Keyboard Shortcuts

### Essential
- `K` - Keep/Like track (most used!)
- `D` - Dislike (move to trash)
- `S` - Skip (no action)
- `Q` - Quit session

### With Destination Folder
- `A` - Like + keep artwork (if has artwork)
- `L` - Like + remove artwork

### Advanced
- `X` - Keep in place + remove artwork
- `R` - Replay current track

## Tips

### For Best Experience
- Use keyboard exclusively (faster workflow)
- Process tracks in batches
- Review trash folder before deleting permanently
- Use shuffle mode for variety

### Common Workflows

**Clean New Downloads:**
```
Source: ~/Downloads/PromoMusic
Destination: ~/Music/Library
Mode: Sorted
→ Move liked tracks to library
→ Delete disliked tracks
```

**Audit Existing Library:**
```
Source: ~/Music/Library
Destination: (none)
Mode: Shuffle
→ Mark bad tracks for removal
→ Tracks stay in place
```

**Prepare USB for Gig:**
```
Source: ~/Music/Library
Destination: /Volumes/USB/DJ
Mode: Sorted
→ Select best tracks
→ Remove artwork to save space (L key)
```

## Troubleshooting

### App won't start
```bash
# Clear and reinstall
rm -rf node_modules .next pnpm-lock.yaml
pnpm install
pnpm tauri:dev
```

### Build errors
```bash
# Update Rust
rustup update

# Clean Rust build
cd src-tauri
cargo clean
cd ..
pnpm tauri:dev
```

### No audio files found
- Check folder has MP3, WAV, M4A, FLAC, or AIFF files
- Make sure files aren't in `_trash` subfolder
- Check if files were already processed (history)

### Audio won't play
- Verify file format is supported
- Check system audio is working
- Try different audio file

## Building for Distribution

```bash
# Build production version
pnpm tauri:build

# Find built app in:
# macOS: src-tauri/target/release/bundle/macos/
# Windows: src-tauri/target/release/bundle/msi/
# Linux: src-tauri/target/release/bundle/deb/
```

## Need Help?

- 📖 Read `README.md` for full documentation
- 🏗️ Check `ARCHITECTURE.md` for technical details
- 🎯 See `FEATURES.md` for all features
- 🐛 Check console for error messages

## Next Steps

After your first session:
1. Review the `_trash` folder
2. Check destination folder (if used)
3. Look at `~/.vibe_machine/liked_history.json`
4. Process more folders!

---

**Enjoy cleaning your library!** 🎵✨

Remember: The first few tracks will feel slow, but once you get the rhythm with keyboard shortcuts, you'll fly through hundreds of tracks per session!

