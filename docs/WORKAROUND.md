# Quick Workaround: Build Without Dev Server

If you're stuck with the EPERM issue and just want to test the app, here's a quick workaround:

## Build Production Version

```bash
cd /Users/albertobarboza/Dev/Repositories/DJTools/VibeMachine

# Build the app (takes ~5 minutes first time)
pnpm tauri:build
```

## Run the Built App

```bash
# Open the app
open src-tauri/target/release/bundle/macos/Vibe\ Machine.app

# Or run from command line
./src-tauri/target/release/bundle/macos/Vibe\ Machine.app/Contents/MacOS/vibe-machine
```

## Why This Works

- Production builds are static (no dev server needed)
- No network binding = no permissions needed
- Just slower iteration (need to rebuild for each change)

## Development Workflow

Until you fix the firewall issue:

1. Make code changes
2. Run `pnpm tauri:build`
3. Test the built app
4. Repeat

Not ideal, but it works! 🎵

---

See `TROUBLESHOOTING_MACOS.md` for permanent solutions.


