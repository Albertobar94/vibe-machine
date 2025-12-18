# Architecture Documentation

## Overview

Vibe Machine is a desktop application built with **Tauri** (Rust backend) and **Next.js** (React frontend). This architecture provides native performance, small bundle size, and a modern web-based UI.

## Tech Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Utility-first styling
- **shadcn/ui** - High-quality component library
- **Framer Motion** - Smooth animations
- **Lucide React** - Icon library

### Backend (Tauri/Rust)
- **Tauri 1.5** - Desktop app framework
- **audiotags** - Audio metadata reading
- **walkdir** - Recursive directory traversal
- **serde** - Serialization/deserialization
- **sha2** - File hashing for history
- **base64** - Artwork encoding

## Architecture Layers

```
┌─────────────────────────────────────────┐
│         Frontend (Next.js/React)         │
│  ┌───────────────────────────────────┐  │
│  │  Components                       │  │
│  │  - FolderSelector                 │  │
│  │  - PlayerInterface                │  │
│  │  - TrackDisplay                   │  │
│  │  - ControlButtons                 │  │
│  │  - StatsBar                       │  │
│  │  - SessionSummary                 │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │  Libraries                        │  │
│  │  - tauri.ts (API wrapper)         │  │
│  │  - keyboard.ts (shortcuts)        │  │
│  │  - utils.ts (helpers)             │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
                    │
                    │ IPC (Tauri Commands)
                    ↓
┌─────────────────────────────────────────┐
│         Backend (Tauri/Rust)             │
│  ┌───────────────────────────────────┐  │
│  │  Modules                          │  │
│  │  - audio.rs (metadata/artwork)    │  │
│  │  - history.rs (tracking)          │  │
│  │  - file_ops.rs (scanning/moving)  │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │  External Crates                  │  │
│  │  - audiotags                      │  │
│  │  - walkdir                        │  │
│  │  - sha2, base64, serde            │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
                    │
                    ↓
         ┌──────────────────────┐
         │  File System         │
         │  - Audio files       │
         │  - Metadata          │
         │  - History DB        │
         └──────────────────────┘
```

## Data Flow

### 1. Application Startup
```
User launches app
  → Tauri loads webview
  → Next.js app renders
  → FolderSelector shown
```

### 2. Folder Selection
```
User clicks "Select Folder"
  → Frontend calls selectFolder()
  → Rust opens native file dialog
  → User selects folder
  → Path returned to frontend
```

### 3. Track Scanning
```
User clicks "Start Session"
  → Frontend calls scanFolder(path)
  → Rust recursively walks directory
  → Filters audio files
  → Checks history for already-liked tracks
  → Returns track list to frontend
```

### 4. Track Playback
```
Frontend loads track
  → Calls getTrackMetadata(path)
  → Rust reads audio tags
  → Returns metadata to frontend
  → Frontend loads artwork via getArtwork(path)
  → Rust extracts embedded artwork
  → Returns base64-encoded image
  → Audio element loads file via asset:// protocol
```

### 5. User Decision
```
User presses keyboard shortcut
  → Keyboard handler captures event
  → Calls onDecision(action)
  → Frontend calls appropriate Rust command:
    - moveFile() for like/dislike
    - removeArtwork() if needed
    - markLiked() to update history
  → Rust performs file operations
  → Frontend updates stats
  → Loads next track
```

## Component Responsibilities

### FolderSelector
- Folder selection UI
- Mode selection (shuffle/sorted)
- Session initialization

### PlayerInterface
- Main orchestration component
- Track scanning
- State management
- Session flow control

### TrackDisplay
- Artwork rendering
- Metadata display
- Audio playback control
- Progress visualization

### ControlButtons
- Decision buttons
- Keyboard shortcut handling
- Action dispatch

### StatsBar
- Real-time statistics
- Progress tracking
- Visual feedback

### SessionSummary
- Final statistics
- Session completion screen
- Restart functionality

## State Management

State is managed using React hooks:
- `useState` - Component-local state
- `useEffect` - Side effects (audio, metadata loading)
- `useRef` - Audio element reference

No global state management needed due to simple linear flow.

## File Operations

### Scanning
1. Walk directory tree with `walkdir`
2. Filter by audio extensions
3. Exclude system files (`.DS_Store`, etc.)
4. Exclude `_trash` folder
5. Check against history
6. Sort or shuffle results

### Moving
1. Validate source exists
2. Create destination directory if needed
3. Handle filename conflicts (append `_1`, `_2`, etc.)
4. Move file with `fs::rename`
5. Optionally remove artwork

### Artwork Removal
1. Read audio tags with `audiotags`
2. Remove album cover
3. Write tags back to file

## History Tracking

- Stored in `~/.vibe_machine/liked_history.json`
- Hash-based identification (path + file size)
- Prevents re-processing liked tracks
- Persists across sessions

Structure:
```json
{
  "abc123...": {
    "path": "/path/to/track.mp3",
    "action": "like_with_artwork",
    "timestamp": 1234567890
  }
}
```

## Security

Tauri provides several security features:
- **Allowlist**: Only enabled APIs are accessible
- **CSP**: Content Security Policy (optional)
- **Asset Protocol**: Scoped file access
- **IPC**: Type-safe communication between frontend and backend

Current allowlist:
- `dialog.open` - Folder selection
- `fs.all` - File operations (scoped)
- `protocol.asset` - Audio file loading

## Performance Considerations

### Frontend
- Framer Motion animations use GPU acceleration
- Images loaded on-demand
- Components lazy-load when needed
- Minimal re-renders with proper React patterns

### Backend
- Rust provides native performance
- Lazy loading of metadata (only when track is shown)
- Efficient file walking with `walkdir`
- Minimal memory footprint

## Future Enhancements

Potential improvements:
1. **Audio Fingerprinting** - Use AcoustID for metadata lookup
2. **Batch Operations** - Process multiple tracks at once
3. **Playlist Export** - Export liked tracks as playlist
4. **Smart Sorting** - ML-based track recommendations
5. **Cloud Sync** - Sync history across devices
6. **Advanced Filters** - Filter by BPM, key, genre
7. **Waveform Display** - Visual audio representation

## Development Guidelines

### Adding New Features

1. **Backend (Rust)**
   - Add command in appropriate module
   - Use `#[tauri::command]` attribute
   - Register in `main.rs`
   - Handle errors properly

2. **Frontend (TypeScript)**
   - Add function in `lib/tauri.ts`
   - Type interfaces in `lib/types.ts`
   - Create/update components as needed
   - Follow existing patterns

### Code Style

- **Rust**: Follow `cargo fmt` standards
- **TypeScript**: Use ESLint + Prettier
- **React**: Functional components with hooks
- **CSS**: Tailwind utilities, shadcn patterns

### Testing

- Unit tests: Test business logic
- Integration tests: Test Tauri commands
- E2E tests: Test complete user flows
- Manual testing: Essential for UI/UX

## Build Process

### Development
```bash
npm run tauri:dev
```
- Starts Next.js dev server
- Watches Rust code for changes
- Hot-reload for frontend
- Auto-recompile for backend

### Production
```bash
npm run tauri:build
```
- Builds Next.js static export
- Compiles Rust in release mode
- Creates platform-specific bundles
- Signs app (macOS/Windows if configured)

## Deployment

### Distribution Options
1. **Direct Download** - Distribute DMG/MSI/AppImage
2. **Auto-updater** - Tauri built-in updater
3. **App Stores** - Mac App Store, Microsoft Store, Snap Store

### Platform-Specific Notes

**macOS**
- May require code signing for distribution
- Notarization needed for Gatekeeper

**Windows**
- MSI installer recommended
- Code signing improves trust

**Linux**
- AppImage for universal compatibility
- Snap/Flatpak for app stores

---

This architecture provides a solid foundation for a modern, performant desktop application while maintaining simplicity and maintainability.


