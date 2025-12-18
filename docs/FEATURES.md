# Vibe Machine - Feature Documentation

## Core Features

### 🎵 Smart Audio Scanning
- **Recursive folder scanning** - Automatically finds all audio files in subfolders
- **Format support** - MP3, WAV, M4A, FLAC, AIFF
- **Smart filtering** - Ignores system files (`.DS_Store`, etc.) and trash folder
- **History-aware** - Skips tracks you've already processed

### 🎨 Beautiful Interface
- **Modern dark theme** - Easy on the eyes during long sessions
- **Smooth animations** - Framer Motion powered transitions
- **Responsive layout** - Adapts to different window sizes
- **Album artwork display** - Shows embedded artwork beautifully
- **Real-time progress** - Visual progress bar and stats

### 🎧 Intelligent Playback
- **Preview system** - Plays key moments of each track
- **Audio metadata** - Shows artist, title, album, genre, BPM, key
- **File information** - Size, format, duration
- **Native playback** - Uses system audio for best quality

### ⚡ Quick Decision Making
- **Keyboard shortcuts** - Lightning-fast workflow
- **Multiple actions** - Like, dislike, skip, keep in place
- **Artwork control** - Option to keep or remove album art
- **Instant feedback** - Immediate visual response

### 📊 Session Tracking
- **Live statistics** - Tracks liked, disliked, skipped in real-time
- **Progress tracking** - See how far through your library you are
- **Session summary** - Beautiful completion screen with stats
- **Like percentage** - Gamified metric showing your taste

### 💾 Smart History
- **Persistent memory** - Never review the same track twice
- **Hash-based tracking** - Identifies files even if moved
- **Cross-session** - History persists between app launches
- **Privacy-focused** - All data stored locally

### 🎲 Playback Modes
- **Sorted mode** - Alphabetical order (default)
- **Shuffle mode** - Random discovery experience

## Feature Details

### Decision Actions

#### With Destination Folder Set:

**Like + Artwork (A)**
- Moves track to destination folder
- Keeps embedded artwork
- Marks as liked in history

**Like without Artwork (L)**
- Moves track to destination folder
- Removes embedded artwork (saves space)
- Marks as liked in history

**Keep in Place (K)**
- Leaves track in original location
- Marks as liked in history
- Perfect for organized libraries

**Keep in Place (No Art) (X)**
- Leaves track in original location
- Removes embedded artwork
- Marks as liked in history

**Dislike (D)**
- Moves track to `_trash` subfolder
- Easy to review or permanently delete later

**Skip (S)**
- Takes no action
- Doesn't mark in history (will show again)

**Replay (R)**
- Restarts current track preview
- Doesn't advance or count as decision

**Quit (Q)**
- Ends session immediately
- Shows summary statistics

#### Without Destination Folder:

When no destination is set, tracks stay in place:
- **K** - Mark as liked (keep as-is)
- **X** - Mark as liked (remove artwork)
- **D** - Move to trash
- **S** - Skip
- **R** - Replay
- **Q** - Quit

### Metadata Display

**Always Shown:**
- Title
- Artist
- Album
- Genre
- BPM (if available)
- Key (if available)
- Duration
- File size
- File format

**Visual Indicators:**
- Artwork badge (if embedded art present)
- File type badge
- Progress bar with timestamps
- Live playback position

### Statistics

**During Session:**
- Current track number / total tracks
- Tracks liked
- Tracks disliked
- Tracks skipped

**Session Summary:**
- Total tracks processed
- Like count
- Dislike count
- Skip count
- Like percentage (gamified metric)

### File Organization

**Source Folder:**
- Your original music library
- Can have any subfolder structure
- Files stay organized by your existing structure

**Destination Folder (Optional):**
- Where liked tracks are moved
- All tracks copied to root level
- Automatic duplicate handling (`file_1.mp3`, `file_2.mp3`)

**Trash Folder:**
- Created as `_trash` in source folder
- Disliked tracks moved here
- Easy to review before permanent deletion
- Automatically excluded from future scans

## Workflow Example

### Typical Session:

1. **Launch App**
   - Beautiful splash screen with logo
   - Simple, clear options

2. **Select Folders**
   - Choose source folder (where music is)
   - Optionally choose destination (where to move liked tracks)
   - Toggle shuffle if desired

3. **Start Session**
   - App scans for audio files
   - Loads first track automatically
   - Shows artwork and metadata

4. **Review Tracks**
   - Listen to preview
   - Check metadata
   - Make instant decision with keyboard
   - Track advances automatically

5. **Complete Session**
   - See summary statistics
   - View like percentage
   - Start new session or quit

### Power User Tips:

- **Use keyboard exclusively** - Never touch the mouse during sessions
- **Trust the preview** - First few seconds usually tell the story
- **Batch process** - Set aside time for focused library cleaning
- **Regular sessions** - Process new music as you acquire it
- **Review trash** - Periodically check `_trash` before permanent deletion

## Technical Features

### Performance
- **Native speed** - Rust backend for instant file operations
- **Lazy loading** - Only loads data when needed
- **Efficient scanning** - Optimized directory traversal
- **Small bundle** - Tauri apps are tiny compared to Electron

### Security
- **Local-only** - No internet required, no data sent anywhere
- **Sandboxed** - Limited file system access
- **Native dialogs** - OS-native folder selection

### Compatibility
- **Cross-platform** - Works on macOS, Windows, Linux
- **Audio formats** - All common DJ formats supported
- **Any library size** - Tested with libraries of 10,000+ tracks

## Future Features (Roadmap)

Potential enhancements:
- 🎵 Audio fingerprinting for auto-tagging
- 🎨 Bulk artwork operations
- 📝 Playlist export (M3U, XML)
- 🔍 Advanced search and filters
- 📊 Library analytics
- ☁️ History sync across devices
- 🎛️ Custom keyboard shortcuts
- 🌈 Theme customization
- 📱 Mobile companion app
- 🤖 ML-based recommendations

## Use Cases

### DJ Library Curation
- Clean up after downloading promo packs
- Remove tracks that don't fit your style
- Organize by quality/style
- Prepare USB for gigs

### Music Collection Management
- Remove duplicate/low-quality files
- Organize personal music library
- Curate playlists
- Discover forgotten gems

### Radio Station
- Process submitted tracks
- Curate rotation
- Remove inappropriate content
- Build playlists

### Record Label
- Review demos
- A&R workflows
- Catalog management
- Release preparation

---

Vibe Machine makes library cleaning feel less like work and more like a game! 🎮


