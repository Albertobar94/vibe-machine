#!/usr/bin/env python3
"""
The Vibe Machine - Interactive Music Sorter
Quickly sort your music library by listening to previews and making instant decisions.
"""

import os
import sys
import time
import shutil
import random
import tempfile
from pathlib import Path
from mutagen.easyid3 import EasyID3
from mutagen.id3 import ID3, TKEY, APIC
from mutagen.mp4 import MP4
from mutagen.flac import FLAC
from mutagen.wave import WAVE
from mutagen import File as MutagenFile
import pygame
import requests
import subprocess
import json
import threading
import select
import hashlib

# Audio file extensions
AUDIO_EXTENSIONS = {'.mp3', '.wav', '.m4a', '.flac', '.aiff', '.aif'}

# Config directory for memory/cache
CONFIG_DIR = Path.home() / '.vibe_machine'
HISTORY_FILE = CONFIG_DIR / 'liked_history.json'
FOLDER_CACHE_FILE = CONFIG_DIR / 'folder_cache.json'

# macOS system files to ignore
IGNORE_PATTERNS = {
    '.DS_Store',
    '.AppleDouble',
    '.LSOverride',
    '.Spotlight-V100',
    '.Trashes',
    '.fseventsd',
}

def should_ignore_file(filepath):
    """Check if file should be ignored (macOS system files)."""
    filename = filepath.name

    if filename.startswith('_'):
        return True
    if filename.startswith('.'):
        return True
    if filename.startswith('._'):
        return True
    if filename in IGNORE_PATTERNS:
        return True

    return False


class LikedHistory:
    """Manage history of liked tracks to avoid re-listening."""

    def __init__(self):
        CONFIG_DIR.mkdir(parents=True, exist_ok=True)
        self.history = self._load_history()

    def _load_history(self):
        """Load history from file."""
        if HISTORY_FILE.exists():
            try:
                with open(HISTORY_FILE, 'r') as f:
                    return json.load(f)
            except:
                return {}
        return {}

    def _save_history(self):
        """Save history to file."""
        try:
            with open(HISTORY_FILE, 'w') as f:
                json.dump(self.history, f, indent=2)
        except:
            pass

    def _get_file_hash(self, filepath):
        """Get a hash based on file path and size for identification."""
        path = Path(filepath)
        # Use path + size + mtime as identifier
        stat = path.stat()
        key = f"{path.absolute()}:{stat.st_size}"
        return hashlib.md5(key.encode()).hexdigest()

    def is_liked(self, filepath):
        """Check if a track has been liked before."""
        file_hash = self._get_file_hash(filepath)
        return file_hash in self.history

    def mark_liked(self, filepath, action='liked'):
        """Mark a track as liked."""
        file_hash = self._get_file_hash(filepath)
        self.history[file_hash] = {
            'path': str(filepath),
            'action': action,
            'timestamp': time.time()
        }
        self._save_history()

    def get_liked_count(self):
        """Get total count of liked tracks."""
        return len(self.history)


class FolderSelector:
    """Interactive folder selection using fzf with caching."""

    def __init__(self):
        CONFIG_DIR.mkdir(parents=True, exist_ok=True)
        self.cache = self._load_cache()

    def _load_cache(self):
        """Load folder cache from file."""
        if FOLDER_CACHE_FILE.exists():
            try:
                with open(FOLDER_CACHE_FILE, 'r') as f:
                    return json.load(f)
            except:
                return {'recent_sources': [], 'recent_destinations': []}
        return {'recent_sources': [], 'recent_destinations': []}

    def _save_cache(self):
        """Save folder cache to file."""
        try:
            with open(FOLDER_CACHE_FILE, 'w') as f:
                json.dump(self.cache, f, indent=2)
        except:
            pass

    def _add_to_recent(self, folder, list_key, max_items=20):
        """Add folder to recent list."""
        folder_str = str(folder)
        if folder_str in self.cache[list_key]:
            self.cache[list_key].remove(folder_str)
        self.cache[list_key].insert(0, folder_str)
        self.cache[list_key] = self.cache[list_key][:max_items]
        self._save_cache()

    def _has_fzf(self):
        """Check if fzf is available."""
        try:
            result = subprocess.run(['which', 'fzf'], capture_output=True, text=True)
            return result.returncode == 0
        except:
            return False

    def _get_folders_for_fzf(self, start_path, include_recent=None):
        """Get list of folders for fzf selection."""
        folders = []

        # Add recent folders at the top if provided
        if include_recent:
            for folder in include_recent:
                if Path(folder).exists():
                    folders.append(f"[recent] {folder}")

        # Add folders from start_path
        try:
            start = Path(start_path)
            for item in sorted(start.iterdir()):
                if item.is_dir() and not item.name.startswith('.'):
                    folders.append(str(item))

            # Also add subfolders one level deep
            for item in sorted(start.iterdir()):
                if item.is_dir() and not item.name.startswith('.'):
                    try:
                        for subitem in sorted(item.iterdir()):
                            if subitem.is_dir() and not subitem.name.startswith('.'):
                                folders.append(str(subitem))
                    except PermissionError:
                        pass
        except:
            pass

        return folders

    def select_folder(self, prompt, start_path=None, recent_key='recent_sources'):
        """Select a folder using fzf or fallback to manual input."""
        if start_path is None:
            start_path = Path.home()

        recent_list = self.cache.get(recent_key, [])

        if self._has_fzf():
            return self._select_with_fzf(prompt, start_path, recent_list, recent_key)
        else:
            return self._select_manual(prompt, recent_list, recent_key)

    def _select_with_fzf(self, prompt, start_path, recent_list, recent_key):
        """Select folder using fzf."""
        folders = self._get_folders_for_fzf(start_path, recent_list)

        if not folders:
            print(f"  No folders found in {start_path}")
            return self._select_manual(prompt, recent_list, recent_key)

        # Create fzf input
        fzf_input = '\n'.join(folders)

        try:
            result = subprocess.run(
                ['fzf', '--prompt', f'{prompt}: ', '--height', '40%', '--reverse',
                 '--preview', 'ls -la {} 2>/dev/null | head -20'],
                input=fzf_input,
                capture_output=True,
                text=True
            )

            if result.returncode == 0 and result.stdout.strip():
                selected = result.stdout.strip()
                # Remove [recent] prefix if present
                if selected.startswith('[recent] '):
                    selected = selected[9:]

                if Path(selected).exists():
                    self._add_to_recent(selected, recent_key)
                    return Path(selected)
        except:
            pass

        return self._select_manual(prompt, recent_list, recent_key)

    def _select_manual(self, prompt, recent_list, recent_key):
        """Fallback manual folder selection."""
        print()
        print(f"  {prompt}")
        print("  " + "-" * 40)

        if recent_list:
            print("  Recent folders:")
            for i, folder in enumerate(recent_list[:5], 1):
                exists = "[OK]" if Path(folder).exists() else "[MISSING]"
                print(f"    {i}. {exists} {folder}")
            print()

        print("  Enter folder path (or number for recent):")
        choice = input("  > ").strip()

        if not choice:
            return None

        # Check if it's a number for recent selection
        if choice.isdigit():
            idx = int(choice) - 1
            if 0 <= idx < len(recent_list):
                folder = Path(recent_list[idx])
                if folder.exists():
                    self._add_to_recent(folder, recent_key)
                    return folder

        # Treat as path
        folder = Path(choice).expanduser()
        if folder.exists():
            self._add_to_recent(folder, recent_key)
            return folder

        print(f"  Folder not found: {folder}")
        return None

# AcoustID API Configuration
ACOUSTID_API_KEY = "2PoXT13t4v"  # ← REPLACE THIS WITH YOUR KEY
ACOUSTID_API_URL = "https://api.acoustid.org/v2/lookup"

class TrackMetadata:
    """Handle track metadata reading and writing."""
    
    def __init__(self, filepath):
        self.filepath = Path(filepath)
        self.ext = self.filepath.suffix.lower()
        self.artist = None
        self.title = None
        self.genre = None
        self.key = None
        self.bpm = None
        self.album = None
        self.duration = 0
        self.tag_source = None  # Track where tags came from
        
        self._read_metadata()
    
    def _read_metadata(self):
        """Read metadata from audio file."""
        try:
            audio_file = MutagenFile(self.filepath)
            if audio_file and audio_file.info:
                self.duration = audio_file.info.length
            
            if self.ext == '.mp3':
                audio = EasyID3(self.filepath)
                self.artist = audio.get('artist', [None])[0]
                self.title = audio.get('title', [None])[0]
                self.genre = audio.get('genre', [None])[0]
                self.album = audio.get('album', [None])[0]
                self.bpm = audio.get('bpm', [None])[0]

                try:
                    id3 = ID3(self.filepath)
                    if 'TKEY' in id3:
                        self.key = str(id3['TKEY'])
                    if 'TBPM' in id3:
                        self.bpm = str(id3['TBPM'])
                except:
                    pass

            elif self.ext == '.m4a':
                audio = MP4(self.filepath)
                self.artist = audio.get('\xa9ART', [None])[0]
                self.title = audio.get('\xa9nam', [None])[0]
                self.genre = audio.get('\xa9gen', [None])[0]
                self.album = audio.get('\xa9alb', [None])[0]
                # M4A BPM tag
                if 'tmpo' in audio:
                    self.bpm = str(audio['tmpo'][0])

            elif self.ext == '.flac':
                audio = FLAC(self.filepath)
                self.artist = audio.get('artist', [None])[0]
                self.title = audio.get('title', [None])[0]
                self.genre = audio.get('genre', [None])[0]
                self.key = audio.get('initialkey', [None])[0]
                self.album = audio.get('album', [None])[0]
                self.bpm = audio.get('bpm', [None])[0]
                
            elif self.ext in ['.wav', '.aiff', '.aif']:
                try:
                    audio = ID3(self.filepath)
                    self.artist = audio.get('TPE1', None)
                    self.title = audio.get('TIT2', None)
                    if 'TKEY' in audio:
                        self.key = str(audio['TKEY'])
                except:
                    pass
            
            # Check if we got tags from file
            if self.artist or self.title:
                self.tag_source = "file"
                
        except Exception:
            pass
    
    def is_complete(self):
        """Check if all required tags are present."""
        return all([self.artist, self.title, self.genre, self.key])
    
    def missing_tags(self):
        """Return list of missing tags."""
        missing = []
        if not self.artist:
            missing.append('artist')
        if not self.title:
            missing.append('title')
        if not self.genre:
            missing.append('genre')
        if not self.key:
            missing.append('key')
        return missing
    
    def generate_fingerprint(self):
        """Generate audio fingerprint using chromaprint (fpcalc)."""
        try:
            result = subprocess.run(
                ['fpcalc', '-json', str(self.filepath)],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0:
                data = json.loads(result.stdout)
                fingerprint = data.get('fingerprint')
                duration = data.get('duration')
                return fingerprint, duration
            else:
                return None, None
                
        except FileNotFoundError:
            return None, None
        except Exception:
            return None, None
    
    def fetch_tags_acoustid(self):
        """Fetch tags using AcoustID + MusicBrainz."""
        if ACOUSTID_API_KEY == "YOUR_API_KEY_HERE":
            return False, "API key not configured"
        
        # Generate fingerprint
        fingerprint, duration = self.generate_fingerprint()
        if not fingerprint:
            return False, "Could not generate audio fingerprint (chromaprint not installed?)"
        
        try:
            # Query AcoustID with simpler meta parameter
            params = {
                'client': ACOUSTID_API_KEY.strip(),  # Remove any whitespace
                'meta': 'recordings',  # Simplified - just get recordings
                'fingerprint': fingerprint,
                'duration': int(duration)
            }
            
            response = requests.get(ACOUSTID_API_URL, params=params, timeout=10)
            
            # Log the actual error
            if response.status_code != 200:
                try:
                    error_data = response.json()
                    if 'error' in error_data:
                        error_msg = error_data['error'].get('message', str(error_data['error']))
                        return False, f"API error: {error_msg}"
                except:
                    pass
                return False, f"HTTP {response.status_code}: {response.text[:100]}"
            
            data = response.json()
            
            if data.get('status') != 'ok':
                return False, f"API status: {data.get('status')} - {data.get('error', {}).get('message', 'Unknown')}"
            
            results = data.get('results', [])
            if not results:
                return False, "No matches found"
            
            # Get best match
            best_match = max(results, key=lambda x: x.get('score', 0))
            score = best_match.get('score', 0)
            
            if score < 0.5:
                return False, f"Low confidence ({score:.0%})"
            
            # Extract metadata
            recordings = best_match.get('recordings', [])
            if not recordings:
                return False, "No metadata"
            
            recording = recordings[0]
            tags_found = []
            
            # Get artist
            if not self.artist:
                artists = recording.get('artists', [])
                if artists:
                    self.artist = artists[0].get('name')
                    tags_found.append('artist')
            
            # Get title
            if not self.title:
                title = recording.get('title')
                if title:
                    self.title = title
                    tags_found.append('title')
            
            if tags_found:
                self.tag_source = f"acoustid ({score:.0%})"
                return True, f"Found: {', '.join(tags_found)} ({score:.0%} match)"
            
            return False, "Match found but no useful tags"
            
        except Exception as e:
            return False, f"Error: {type(e).__name__}: {str(e)}"

    def fetch_tags_fallback(self):
        """Fallback: Try to parse from filename."""
        name = self.filepath.stem
        tags_found = []
        
        # Try "Artist - Title" format
        if ' - ' in name:
            parts = name.split(' - ', 1)
            if not self.artist:
                self.artist = parts[0].strip()
                tags_found.append('artist')
            if not self.title:
                self.title = parts[1].strip()
                tags_found.append('title')
        else:
            if not self.title:
                self.title = name
                tags_found.append('title')
        
        # Set defaults for missing fields
        if not self.artist:
            self.artist = "Unknown Artist"
        if not self.genre:
            self.genre = "Unknown"
        if not self.key:
            self.key = "Unknown"
        
        if tags_found:
            self.tag_source = "filename"
            return True, f"Extracted from filename: {', '.join(tags_found)}"
        else:
            self.tag_source = "defaults"
            return True, "Using defaults"
    
    def fetch_tags_online(self):
        """Attempt to fetch tags using online services."""
        messages = []
        
        # Try AcoustID first
        success, message = self.fetch_tags_acoustid()
        messages.append(f"AcoustID: {message}")
        
        if success:
            # Still need to set defaults for any remaining missing fields
            if not self.genre:
                self.genre = "Unknown"
            if not self.key:
                self.key = "Unknown"
            return True, messages
        
        # Fallback to filename parsing
        success, message = self.fetch_tags_fallback()
        messages.append(f"Fallback: {message}")
        
        return success, messages
    
    def __str__(self):
        """String representation."""
        return f"{self.artist or 'Unknown Artist'} - {self.title or 'Unknown Title'}"

    def get_file_size(self):
        """Get file size in human readable format."""
        size = self.filepath.stat().st_size
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size < 1024:
                return f"{size:.1f} {unit}"
            size /= 1024
        return f"{size:.1f} TB"

    def get_file_type(self):
        """Get file type/extension."""
        return self.ext.upper().lstrip('.')

    def extract_artwork(self):
        """Extract embedded artwork from audio file. Returns (image_data, mime_type) or (None, None)."""
        try:
            if self.ext == '.mp3':
                try:
                    id3 = ID3(self.filepath)
                    for key in id3.keys():
                        if key.startswith('APIC'):
                            apic = id3[key]
                            return apic.data, apic.mime
                except:
                    pass

            elif self.ext == '.m4a':
                audio = MP4(self.filepath)
                if 'covr' in audio:
                    cover = audio['covr'][0]
                    # MP4 cover format: 13=JPEG, 14=PNG
                    mime = 'image/jpeg' if cover.imageformat == 13 else 'image/png'
                    return bytes(cover), mime

            elif self.ext == '.flac':
                audio = FLAC(self.filepath)
                if audio.pictures:
                    pic = audio.pictures[0]
                    return pic.data, pic.mime

        except Exception:
            pass

        return None, None

    def save_artwork_temp(self):
        """Save artwork to a temporary file. Returns path or None."""
        data, mime = self.extract_artwork()
        if not data:
            return None

        # Determine extension from mime type
        ext_map = {
            'image/jpeg': '.jpg',
            'image/png': '.png',
            'image/gif': '.gif',
        }
        ext = ext_map.get(mime, '.jpg')

        try:
            fd, path = tempfile.mkstemp(suffix=ext, prefix='vibe_artwork_')
            os.write(fd, data)
            os.close(fd)
            return path
        except:
            return None


class AudioPlayer:
    """Handle audio playback with pygame."""
    
    def __init__(self):
        pygame.mixer.init(frequency=44100, size=-16, channels=2, buffer=512)
        self.current_file = None
        self.duration = 0
        self.is_playing = False
        self.start_time = 0
    
    def load(self, filepath, duration=0):
        """Load an audio file."""
        try:
            pygame.mixer.music.load(str(filepath))
            self.duration = duration
            self.current_file = filepath
            return True
        except Exception:
            return False
    
    def play_from(self, start_seconds):
        """Play from a specific position."""
        try:
            pygame.mixer.music.play(start=start_seconds)
            self.is_playing = True
            self.start_time = start_seconds
            return True
        except Exception:
            return False
    
    def stop(self):
        """Stop playback."""
        pygame.mixer.music.stop()
        self.is_playing = False
    
    def get_position(self):
        """Get current playback position in seconds."""
        if self.is_playing:
            pos = pygame.mixer.music.get_pos() / 1000.0
            return self.start_time + pos
        return 0


class InteractiveDisplay:
    """Handle terminal display updates."""

    def __init__(self):
        self.artwork_renderer = self._detect_artwork_renderer()
        self._update_terminal_size()

    def _update_terminal_size(self):
        """Update terminal dimensions."""
        size = shutil.get_terminal_size((80, 24))
        self.width = size.columns
        self.height = size.lines

    def _detect_artwork_renderer(self):
        """Detect available artwork renderer (chafa, imgcat, or None)."""
        # Try chafa first (works in most terminals)
        try:
            result = subprocess.run(['which', 'chafa'], capture_output=True, text=True)
            if result.returncode == 0:
                return 'chafa'
        except:
            pass

        # Try imgcat (iTerm2)
        try:
            result = subprocess.run(['which', 'imgcat'], capture_output=True, text=True)
            if result.returncode == 0:
                return 'imgcat'
        except:
            pass

        return None

    def clear(self):
        """Clear screen and reset terminal state."""
        sys.stdout.write("\033[0m")    # Reset all attributes
        sys.stdout.write("\033[2J")    # Clear entire screen
        sys.stdout.write("\033[H")     # Move to home position
        sys.stdout.write("\033[?25h")  # Show cursor
        sys.stdout.flush()

    def move_to_top(self):
        """Move cursor to top of screen."""
        sys.stdout.write("\033[H")
        sys.stdout.flush()

    def get_artwork_size(self):
        """Calculate optimal artwork size based on terminal dimensions."""
        self._update_terminal_size()
        # Reserve space for header (2), track info (6), controls (2), progress (2), padding (4)
        reserved_lines = 16
        available_height = max(10, self.height - reserved_lines)
        # Width: use about 40% of terminal width, but cap it reasonably
        available_width = max(20, min(self.width // 2, 60))
        # Use the smaller dimension to keep aspect ratio
        size = min(available_height, available_width)
        return size

    def display_artwork(self, artwork_path, size=None):
        """Display artwork in terminal. Returns list of lines for the artwork area."""
        if size is None:
            size = self.get_artwork_size()

        if not artwork_path or not self.artwork_renderer:
            return ["[No artwork]" if not artwork_path else "[Install chafa for artwork]"]

        try:
            if self.artwork_renderer == 'chafa':
                # Use clean settings for macOS terminal compatibility
                result = subprocess.run(
                    ['chafa', '-s', f'{size}x{size}',
                     '--format', 'symbols',
                     '--symbols', 'block+border',
                     '--work', '9',
                     artwork_path],
                    capture_output=True,
                    text=True,
                    timeout=2
                )
                if result.returncode == 0:
                    return result.stdout.split('\n')
            elif self.artwork_renderer == 'imgcat':
                result = subprocess.run(
                    ['imgcat', '-W', f'{size}', artwork_path],
                    capture_output=True,
                    text=True,
                    timeout=2
                )
                if result.returncode == 0:
                    return result.stdout.split('\n')
        except:
            pass

        return ["[Artwork error]"]


class VibeMachine:
    """Main application for sorting tracks."""

    def __init__(self, source_folder, destination_folder=None, track_order='sorted'):
        self.source_folder = Path(source_folder)
        self.destination_folder = Path(destination_folder) if destination_folder else None
        self.trash_folder = self.source_folder / "_trash"
        self.player = AudioPlayer()
        self.display = InteractiveDisplay()
        self.track_order = track_order  # 'sorted' or 'random'
        self.history = LikedHistory()  # Track liked history

        self.stats = {
            'total': 0,
            'liked': 0,
            'liked_with_artwork': 0,
            'liked_without_artwork': 0,
            'liked_in_place': 0,
            'liked_in_place_no_art': 0,
            'disliked': 0,
            'skipped': 0,
            'ignored': 0,
            'already_liked': 0
        }

        self.user_decision = None
        self.decision_lock = threading.Lock()
        self.current_artwork_path = None  # Temporary artwork file path
        self.current_track_path = None  # Current track's full path

        # Create folders
        if self.destination_folder:
            self.destination_folder.mkdir(parents=True, exist_ok=True)
        self.trash_folder.mkdir(parents=True, exist_ok=True)
    
    def find_audio_files(self):
        """Find all audio files in source folder and subfolders, ignoring system files and already-liked tracks."""
        files = []
        ignored = 0
        already_liked = 0

        for ext in AUDIO_EXTENSIONS:
            # Use rglob for recursive search in subfolders
            for filepath in self.source_folder.rglob(f"*{ext}"):
                if should_ignore_file(filepath):
                    ignored += 1
                    continue
                # Skip _trash folder
                if '_trash' in filepath.parts:
                    ignored += 1
                    continue
                # Skip already liked tracks
                if self.history.is_liked(filepath):
                    already_liked += 1
                    continue
                files.append(filepath)

        self.stats['ignored'] = ignored
        self.stats['already_liked'] = already_liked

        if self.track_order == 'random':
            random.shuffle(files)
        else:
            files.sort()

        return files
    
    def render_screen(self, metadata, track_num, total_tracks, preview_stage, elapsed_time, max_time):
        """Render screen dynamically sized to terminal."""
        self.display._update_terminal_size()
        term_width = self.display.width
        term_height = self.display.height

        # Hide cursor and move to top
        sys.stdout.write("\033[?25l")  # Hide cursor
        sys.stdout.write("\033[H")     # Move to top
        sys.stdout.flush()

        lines = []
        has_artwork = self.current_artwork_path is not None

        # Header with progress
        lines.append("")
        lines.append(f"  VIBE MACHINE                                        [{track_num}/{total_tracks}]")
        lines.append("  " + "-" * min(70, term_width - 4))

        # Show track path (relative to source folder for cleaner display)
        if self.current_track_path:
            try:
                rel_path = self.current_track_path.relative_to(self.source_folder)
                path_str = str(rel_path)
            except ValueError:
                path_str = str(self.current_track_path)
            # Truncate if too long
            max_path_len = term_width - 10
            if len(path_str) > max_path_len:
                path_str = "..." + path_str[-(max_path_len - 3):]
            lines.append(f"  Path: {path_str}")

        # Display artwork at dynamic size
        lines.append("")
        if has_artwork:
            artwork_size = self.display.get_artwork_size()
            artwork_lines = self.display.display_artwork(self.current_artwork_path, size=artwork_size)
            # Add each artwork line with indent
            for art_line in artwork_lines[:artwork_size]:
                lines.append(f"  {art_line}")
        else:
            lines.append("  [No Artwork]")
        lines.append("")

        # Track info - only essential fields
        lines.append(f"  Title:  {metadata.title or '-'}")
        lines.append(f"  Artist: {metadata.artist or '-'}")
        lines.append(f"  Album:  {metadata.album or '-'}")
        lines.append(f"  Genre:  {metadata.genre or '-'}  |  BPM: {metadata.bpm or '-'}  |  Key: {metadata.key or '-'}")
        lines.append(f"  Type:   {metadata.get_file_type()}  |  Size: {metadata.get_file_size()}")

        # Progress bar
        lines.append("")
        playback_pos = self.player.get_position()
        total_duration = metadata.duration or 1
        progress_ratio = min(playback_pos / total_duration, 1.0)
        bar_width = max(20, min(60, term_width - 22))  # Reasonable width
        filled = int(bar_width * progress_ratio)
        empty = bar_width - filled
        progress_bar = f"[{'=' * filled}{'-' * empty}]"
        time_display = f"{int(playback_pos // 60):02d}:{int(playback_pos % 60):02d} / {int(total_duration // 60):02d}:{int(total_duration % 60):02d}"
        lines.append(f"  {progress_bar} {time_display}")

        lines.append("  " + "-" * min(70, term_width - 4))

        # Compact controls - show different options based on whether we have a destination folder
        if self.destination_folder:
            if has_artwork:
                lines.append("  [A] Like+Art  [L] Like  [K] Keep here  [X] Keep (no art)")
                lines.append("  [D] Dislike   [S] Skip  [R] Replay     [Q] Quit")
            else:
                lines.append("  [L] Like  [K] Keep here  [D] Dislike  [S] Skip  [R] Replay  [Q] Quit")
        else:
            # No destination folder - only keep-in-place options
            if has_artwork:
                lines.append("  [K] Like (keep here)  [X] Like (remove art)  [D] Dislike")
                lines.append("  [S] Skip  [R] Replay  [Q] Quit")
            else:
                lines.append("  [K] Like (keep here)  [D] Dislike  [S] Skip  [R] Replay  [Q] Quit")

        # Print lines with proper clearing
        for i in range(term_height - 1):
            if i < len(lines):
                line = lines[i]
                # Reset colors at end of each line and clear to end of line
                sys.stdout.write(f"\033[K{line}\033[0m\n")
            else:
                # Clear empty lines
                sys.stdout.write("\033[K\n")
        sys.stdout.flush()
    
    def input_listener(self):
        """Listen for keyboard input in a separate thread."""
        while True:
            if sys.stdin in select.select([sys.stdin], [], [], 0)[0]:
                char = sys.stdin.read(1).lower()

                with self.decision_lock:
                    if char == 'a':
                        self.user_decision = 'like_with_artwork'
                    elif char == 'l':
                        self.user_decision = 'like_without_artwork'
                    elif char == 'k':
                        self.user_decision = 'keep_in_place'
                    elif char == 'x':
                        self.user_decision = 'keep_in_place_no_art'
                    elif char == 'd':
                        self.user_decision = 'dislike'
                    elif char == 's':
                        self.user_decision = 'skip'
                    elif char == 'r':
                        self.user_decision = 'replay'
                    elif char == 'q':
                        self.user_decision = 'quit'

                if self.user_decision:
                    break

            time.sleep(0.1)
    
    def play_with_live_controls(self, metadata, track_num, total_tracks):
        """Play track with live decision-making."""
        preview_points = [0, 60, 120, 180]
        preview_duration = 5

        for stage_idx, start_time in enumerate(preview_points):
            if start_time >= metadata.duration:
                break

            # Reset decision
            with self.decision_lock:
                self.user_decision = None

            # Start playback
            self.player.play_from(start_time)

            # Start input listener thread
            listener = threading.Thread(target=self.input_listener, daemon=True)
            listener.start()

            # Update display in real-time
            start = time.time()
            while time.time() - start < preview_duration:
                elapsed = time.time() - start

                self.render_screen(
                    metadata,
                    track_num,
                    total_tracks,
                    stage_idx,
                    elapsed,
                    preview_duration
                )

                # Check for user decision
                with self.decision_lock:
                    if self.user_decision:
                        self.player.stop()
                        return self.user_decision

                time.sleep(0.1)

            # Stop playback before next segment
            self.player.stop()

            # Brief pause between segments
            if stage_idx < len(preview_points) - 1 and preview_points[stage_idx + 1] < metadata.duration:
                time.sleep(0.3)

        # If no decision made during playback, wait for one
        self.render_screen(metadata, track_num, total_tracks, len(preview_points), 0, 0)

        while True:
            with self.decision_lock:
                if self.user_decision:
                    return self.user_decision
            time.sleep(0.1)
    
    def move_file(self, filepath, destination, remove_artwork=False):
        """Move file to destination, optionally removing artwork."""
        try:
            dest_path = destination / filepath.name

            if dest_path.exists():
                base = dest_path.stem
                ext = dest_path.suffix
                counter = 1
                while dest_path.exists():
                    dest_path = destination / f"{base}_{counter}{ext}"
                    counter += 1

            shutil.move(str(filepath), str(dest_path))

            # Remove artwork if requested
            if remove_artwork:
                self._remove_artwork_from_file(dest_path)

            return True
        except Exception:
            return False

    def _remove_artwork_from_file(self, filepath):
        """Remove embedded artwork from audio file."""
        ext = filepath.suffix.lower()
        try:
            if ext == '.mp3':
                id3 = ID3(filepath)
                # Remove all APIC frames (artwork)
                keys_to_remove = [k for k in id3.keys() if k.startswith('APIC')]
                for key in keys_to_remove:
                    del id3[key]
                id3.save()

            elif ext == '.m4a':
                audio = MP4(filepath)
                if 'covr' in audio:
                    del audio['covr']
                    audio.save()

            elif ext == '.flac':
                audio = FLAC(filepath)
                audio.clear_pictures()
                audio.save()

        except Exception:
            pass  # Silently fail if artwork removal fails
    
    def process_track(self, filepath, track_num, total_tracks):
        """Process a single track."""
        # Full clear and reset before each track
        sys.stdout.write("\033[0m\033[2J\033[H")
        sys.stdout.flush()

        # Clean up previous artwork temp file
        if self.current_artwork_path and os.path.exists(self.current_artwork_path):
            try:
                os.remove(self.current_artwork_path)
            except:
                pass
        self.current_artwork_path = None
        self.current_track_path = filepath  # Store current track path

        # Load metadata
        metadata = TrackMetadata(filepath)

        # Extract artwork
        self.current_artwork_path = metadata.save_artwork_temp()

        # Fetch missing tags if needed
        if not metadata.is_complete():
            metadata.fetch_tags_online()

        # Load audio
        if not self.player.load(filepath, metadata.duration):
            self.stats['skipped'] += 1
            return 'skip'

        # Play with live controls
        while True:
            decision = self.play_with_live_controls(metadata, track_num, total_tracks)

            if decision == 'replay':
                continue
            elif decision in ['like_with_artwork', 'like_without_artwork', 'keep_in_place', 'keep_in_place_no_art', 'dislike', 'skip', 'quit']:
                break

        # Execute decision
        if decision == 'like_with_artwork':
            if self.destination_folder and self.move_file(filepath, self.destination_folder, remove_artwork=False):
                self.stats['liked_with_artwork'] += 1
                self.stats['total'] += 1
                self.history.mark_liked(filepath, 'like_with_artwork')
        elif decision == 'like_without_artwork':
            if self.destination_folder and self.move_file(filepath, self.destination_folder, remove_artwork=True):
                self.stats['liked_without_artwork'] += 1
                self.stats['total'] += 1
                self.history.mark_liked(filepath, 'like_without_artwork')
        elif decision == 'keep_in_place':
            # Like but don't move - just mark as liked
            self.stats['liked_in_place'] += 1
            self.stats['total'] += 1
            self.history.mark_liked(filepath, 'keep_in_place')
        elif decision == 'keep_in_place_no_art':
            # Like, don't move, but remove artwork
            self._remove_artwork_from_file(filepath)
            self.stats['liked_in_place_no_art'] += 1
            self.stats['total'] += 1
            self.history.mark_liked(filepath, 'keep_in_place_no_art')
        elif decision == 'dislike':
            if self.move_file(filepath, self.trash_folder):
                self.stats['disliked'] += 1
                self.stats['total'] += 1
        elif decision == 'skip':
            self.stats['skipped'] += 1
            self.stats['total'] += 1

        # Clean up artwork temp file
        if self.current_artwork_path and os.path.exists(self.current_artwork_path):
            try:
                os.remove(self.current_artwork_path)
            except:
                pass
        self.current_artwork_path = None

        return decision
    
    def show_summary(self, total_tracks):
        """Show final summary."""
        # Full reset and clear
        sys.stdout.write("\033[0m\033[2J\033[H\033[?25h")
        sys.stdout.flush()

        liked_moved = self.stats['liked_with_artwork'] + self.stats['liked_without_artwork']
        liked_in_place = self.stats['liked_in_place'] + self.stats['liked_in_place_no_art']
        liked_total = liked_moved + liked_in_place

        print()
        print("  SESSION COMPLETE")
        print("  " + "-" * 40)
        print(f"  Liked: {liked_total}  |  Disliked: {self.stats['disliked']}  |  Skipped: {self.stats['skipped']}")
        if liked_moved > 0:
            print(f"    - Moved to destination: {liked_moved}")
        if liked_in_place > 0:
            print(f"    - Kept in place: {liked_in_place}")
            if self.stats['liked_in_place_no_art'] > 0:
                print(f"      (artwork removed: {self.stats['liked_in_place_no_art']})")
        if self.stats['already_liked'] > 0:
            print(f"  Already liked (skipped): {self.stats['already_liked']}")
        print()
        if self.destination_folder:
            print(f"  Liked -> {self.destination_folder}")
        print(f"  Trash -> {self.trash_folder}")
        print(f"  History: {self.history.get_liked_count()} total liked tracks remembered")
        print()
    
    def run(self):
        """Run the main application loop."""
        self.display.clear()

        print()
        print("  VIBE MACHINE")
        print("  " + "-" * 40)

        # Find audio files
        audio_files = self.find_audio_files()

        if not audio_files:
            print("  No new audio files found!")
            if self.stats['already_liked'] > 0:
                print(f"  ({self.stats['already_liked']} tracks already liked)")
            return

        print(f"  Found {len(audio_files)} tracks ({self.track_order})")
        print(f"  Source: {self.source_folder}")
        if self.destination_folder:
            print(f"  Destination: {self.destination_folder}")
        if self.stats['already_liked'] > 0:
            print(f"  Skipped {self.stats['already_liked']} previously liked tracks")
        print()
        print("  Controls:")
        if self.destination_folder:
            print("  [A] Like+Art  [L] Like  [K] Keep here  [X] Keep (no art)")
        else:
            print("  [K] Like (keep)  [X] Like (remove art)")
        print("  [D] Dislike   [S] Skip  [R] Replay     [Q] Quit")
        print()
        print("  Press Enter to start...")
        input()

        # Process each track
        for i, filepath in enumerate(audio_files, 1):
            decision = self.process_track(filepath, i, len(audio_files))

            if decision == 'quit':
                break

            # Brief pause before next track
            time.sleep(0.5)

        # Show summary
        self.show_summary(len(audio_files))


def main():
    """Main entry point."""
    # Set terminal to non-canonical mode for instant key detection
    if os.name != 'nt':
        import tty
        import termios

        old_settings = termios.tcgetattr(sys.stdin)
        try:
            source = None
            destination = None
            track_order = 'sorted'

            # Parse command line arguments
            args = sys.argv[1:]
            positional = []
            for arg in args:
                if arg == '--random':
                    track_order = 'random'
                elif arg == '--sorted':
                    track_order = 'sorted'
                elif arg in ['-h', '--help']:
                    print("Usage: vibe_machine [source_folder] [destination_folder] [--random|--sorted]")
                    print()
                    print("Interactive music sorter with subfolder support and memory.")
                    print()
                    print("Arguments:")
                    print("  source_folder       Folder to scan for audio files (optional, uses fzf if available)")
                    print("  destination_folder  Folder to move liked tracks to (optional, keep in place if omitted)")
                    print()
                    print("Options:")
                    print("  --random    Play tracks in random order")
                    print("  --sorted    Play tracks in alphabetical order (default)")
                    print()
                    print("Controls during playback:")
                    print("  A - Like and move (keep artwork)")
                    print("  L - Like and move (remove artwork)")
                    print("  K - Like and keep in place")
                    print("  X - Like, keep in place, remove artwork")
                    print("  D - Dislike (move to _trash)")
                    print("  S - Skip")
                    print("  R - Replay")
                    print("  Q - Quit")
                    print()
                    print("Features:")
                    print("  - Recursively scans subfolders")
                    print("  - Remembers liked tracks to avoid re-listening")
                    print("  - Uses fzf for folder selection if available")
                    print()
                    print("Config stored in: ~/.vibe_machine/")
                    sys.exit(0)
                elif not arg.startswith('-'):
                    positional.append(arg)

            # Get source folder
            if len(positional) >= 1:
                source = positional[0]
            else:
                # Interactive selection
                selector = FolderSelector()
                print()
                print("  VIBE MACHINE")
                print("  " + "-" * 40)
                source = selector.select_folder(
                    "Select source folder (contains audio files)",
                    start_path=Path('/Volumes'),
                    recent_key='recent_sources'
                )
                if not source:
                    print("  No source folder selected. Exiting.")
                    sys.exit(0)

            # Get destination folder (optional)
            if len(positional) >= 2:
                destination = positional[1]
            else:
                # Ask if they want a destination folder
                print()
                print("  Destination folder (optional - press Enter to skip):")
                print("  (Skipping means liked tracks stay in place)")
                choice = input("  > ").strip()
                if choice:
                    if choice.isdigit():
                        # Could be selecting from recent
                        selector = FolderSelector()
                        recent = selector.cache.get('recent_destinations', [])
                        idx = int(choice) - 1
                        if 0 <= idx < len(recent) and Path(recent[idx]).exists():
                            destination = recent[idx]
                            selector._add_to_recent(destination, 'recent_destinations')
                    else:
                        dest_path = Path(choice).expanduser()
                        if dest_path.exists() or choice:
                            destination = dest_path
                            selector = FolderSelector()
                            selector._add_to_recent(destination, 'recent_destinations')

            if not Path(source).exists():
                print(f"  Error: Source folder '{source}' does not exist!")
                sys.exit(1)

            # Switch to cbreak mode for playback
            tty.setcbreak(sys.stdin.fileno())

            vibe_machine = VibeMachine(source, destination, track_order=track_order)
            vibe_machine.run()

        finally:
            termios.tcsetattr(sys.stdin, termios.TCSADRAIN, old_settings)
    else:
        print("Windows support coming soon!")


if __name__ == '__main__':
    main()