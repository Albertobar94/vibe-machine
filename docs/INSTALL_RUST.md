# Install Rust & Run Vibe Machine

You're getting the error because **Rust is not installed**. Here's how to fix it:

## Step 1: Install Rust

### Option A: Homebrew (Recommended for macOS)

```bash
# Install Rust with Homebrew (easiest!)
brew install rust

# That's it! No need to restart terminal
```

### Option B: Official Installer (rustup)

```bash
# Install Rust with rustup (takes ~5 minutes)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# When prompted, press 1 for default installation
# Then follow the on-screen instructions
```

**After installation completes, restart your terminal or run:**
```bash
source $HOME/.cargo/env
```

**Note:** Homebrew is simpler, but `rustup` gives you more control over Rust versions and toolchains. Either works perfectly!

## Step 2: Verify Installation

```bash
# Check Rust is installed
rustc --version  # Should show: rustc 1.x.x
cargo --version  # Should show: cargo 1.x.x
```

## Step 3: Install Tauri Prerequisites (macOS)

```bash
# Xcode Command Line Tools (if not already installed)
xcode-select --install
```

## Step 4: Install Dependencies

```bash
cd /Users/albertobarboza/Dev/Repositories/DJTools/VibeMachine

# Install JavaScript dependencies
pnpm install

# This will also install @tauri-apps/cli automatically
```

## Step 5: Run the App!

```bash
pnpm tauri:dev
```

The first run will:
1. Download Rust crates (dependencies) - takes 2-3 minutes
2. Compile the Rust backend - takes 5-10 minutes
3. Start Next.js dev server
4. Open the app window

**Subsequent runs are much faster (10-20 seconds)!**

## Troubleshooting

### "cargo: command not found" after installing Rust
```bash
# If installed with rustup, restart terminal or run:
source $HOME/.cargo/env

# If installed with Homebrew, verify brew path:
which cargo  # Should show: /opt/homebrew/bin/cargo or /usr/local/bin/cargo
```

### "error: linker `cc` not found"
```bash
# Install Xcode Command Line Tools
xcode-select --install
```

### Still having issues?
```bash
# Check Rust installation
rustup show

# Update Rust to latest
rustup update

# Clean and retry
cd src-tauri
cargo clean
cd ..
pnpm tauri:dev
```

## Quick Reference

```bash
# Development
pnpm tauri:dev     # Run in dev mode (hot reload)

# Production Build
pnpm tauri:build   # Build for production

# Clean Everything
pnpm clean:all     # Remove all dependencies
pnpm install       # Reinstall
```

## What Gets Installed

### Rust (~500 MB)
- rustc (compiler)
- cargo (package manager)
- rustup (toolchain manager)

### Tauri Dependencies (~200 MB)
- audiotags, walkdir, serde, etc.
- Compiled on first run

### Total First-Time Setup
- Time: ~15-20 minutes (mostly compiling Rust)
- Disk: ~700 MB

---

After the first successful build, development is **fast**! 🚀

