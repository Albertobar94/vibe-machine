# Setup Instructions

## Prerequisites

Before running Vibe Machine, ensure you have the following installed:

1. **Node.js** (v18 or higher)
   - Download from [nodejs.org](https://nodejs.org/)
   - Verify installation: `node --version`

2. **pnpm** (v8 or higher)
   - Install globally: `npm install -g pnpm`
   - Verify installation: `pnpm --version`

3. **Rust** (latest stable)
   - **macOS**: `brew install rust` (recommended)
   - **Other platforms**: Install from [rustup.rs](https://rustup.rs/)
   - Verify installation: `rustc --version`

3. **Tauri Prerequisites**
   
   ### macOS
   ```bash
   xcode-select --install
   ```

   ### Linux (Debian/Ubuntu)
   ```bash
   sudo apt update
   sudo apt install libwebkit2gtk-4.0-dev \
     build-essential \
     curl \
     wget \
     file \
     libssl-dev \
     libgtk-3-dev \
     libayatana-appindicator3-dev \
     librsvg2-dev
   ```

   ### Windows
   - Install Microsoft Visual Studio C++ Build Tools
   - Install WebView2 (usually pre-installed on Windows 11)

## Installation

1. **Clone or navigate to the project directory**
   ```bash
   cd VibeMachine
   ```

2. **Install Node dependencies**
   ```bash
   pnpm install
   ```

3. **Install Rust dependencies** (automatic on first run)
   ```bash
   cd src-tauri
   cargo fetch
   cd ..
   ```

## Running the App

### Development Mode
```bash
pnpm tauri:dev
```

This will:
- Start the Next.js development server
- Launch the Tauri app with hot-reload
- Open the app window automatically

### Building for Production

```bash
pnpm tauri:build
```

The built application will be in `src-tauri/target/release/bundle/`

#### Platform-specific outputs:
- **macOS**: `.dmg` and `.app` in `bundle/macos/`
- **Linux**: `.deb`, `.AppImage` in `bundle/deb/` and `bundle/appimage/`
- **Windows**: `.exe` and `.msi` in `bundle/msi/`

## Troubleshooting

### Common Issues

1. **"fpcalc not found" or audio fingerprinting errors**
   - Audio fingerprinting is optional and not yet implemented in this version
   - The app will work fine without it

2. **Build errors with Rust**
   - Make sure you have the latest Rust: `rustup update`
   - Clear the build cache: `cd src-tauri && cargo clean`

3. **Next.js build errors**
   - Delete `node_modules` and `.next`: `rm -rf node_modules .next`
   - Reinstall: `pnpm install`

4. **Missing dependencies on Linux**
   - Make sure all system dependencies are installed (see Prerequisites above)

5. **Audio playback issues**
   - Supported formats: MP3, WAV, M4A, FLAC, AIFF
   - Make sure your system has proper audio codecs installed

### Getting Help

If you encounter issues:
1. Check the console output for error messages
2. Look at the Tauri logs: `~/.vibe_machine/logs/`
3. Ensure all prerequisites are properly installed
4. Try running in development mode first to see detailed errors

## Development Tips

### Project Structure
- `app/` - Next.js pages and layouts
- `components/` - React components
- `lib/` - TypeScript utilities
- `src-tauri/src/` - Rust backend code

### Hot Reload
In development mode, changes to:
- TypeScript/React files - Auto-reload in browser
- Rust files - Auto-recompile and restart app

### Debugging
- Frontend: Use browser DevTools (Cmd+Option+I on macOS)
- Backend: Check terminal output where you ran `npm run tauri:dev`

## Next Steps

After setup, check out:
- `README.md` - Full feature documentation
- `PROMPT.md` - Original requirements
- Source code comments for implementation details

Enjoy cleaning your music library! 🎵

