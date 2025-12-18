# Visual Guide - Vibe Machine UI

This document describes the visual interface and user flow.

## Color Scheme

```
Primary Purple:   #A855F7  (rgb(168, 85, 247))
Primary Pink:     #EC4899  (rgb(236, 72, 153))
Success Green:    #10B981  (rgb(16, 185, 129))
Danger Red:       #EF4444  (rgb(239, 68, 68))
Background:       #0F172A  (rgb(15, 23, 42))
Card Background:  #1E293B  (rgb(30, 41, 59))
```

## Screen Flow

```
┌─────────────────┐
│  Splash Screen  │  ← User launches app
│  (Setup)        │
└────────┬────────┘
         │
         │ Select folders & start
         ↓
┌─────────────────┐
│  Player Screen  │  ← Main interface
│  (Playback)     │
└────────┬────────┘
         │
         │ Complete session or quit
         ↓
┌─────────────────┐
│  Summary Screen │  ← Statistics
│  (Results)      │
└────────┬────────┘
         │
         │ Start new session
         ↓
    (back to top)
```

## Screen Layouts

### 1. Splash/Setup Screen

```
┌────────────────────────────────────────────────────┐
│                                                    │
│                    🎵 + ✨                         │
│                                                    │
│              VIBE MACHINE                          │
│     Clean your music library with style           │
│                                                    │
│  ┌──────────────────────────────────────────────┐ │
│  │ Source Folder (Audio Files)                  │ │
│  │ [📁 Select folder...]                        │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
│  ┌──────────────────────────────────────────────┐ │
│  │ Destination Folder (Optional)                │ │
│  │ [📁 Keep in place]                           │ │
│  │ Leave empty to keep liked tracks in place    │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
│  ┌──────────────────────────────────────────────┐ │
│  │ Shuffle Mode              [OFF] ← toggle     │ │
│  │ Play tracks in random order                  │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
│  ┌──────────────────────────────────────────────┐ │
│  │     ✨ Start Vibe Session                    │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
└────────────────────────────────────────────────────┘
```

### 2. Player Screen

```
┌────────────────────────────────────────────────────┐
│  Stats Bar                                         │
│  ┌──────────────────────────────────────────────┐ │
│  │ 🎵 Track 5 of 42          ❤️15  ❌3  ⏭️2    │ │
│  │ 12% complete                                 │ │
│  │ ████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░         │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
│  ┌──────────────────────────────────────────────┐ │
│  │  Path: Music/Techno/artist-track.mp3        │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
│  ┌─────────────┐  ┌──────────────────────────┐   │
│  │             │  │  Purple Dreams            │   │
│  │   [Album]   │  │  DJ Producer              │   │
│  │   [Art]     │  │                           │   │
│  │   [Here]    │  │  Album: Summer Vibes      │   │
│  │             │  │  Genre: Techno | 128 BPM  │   │
│  │   400x400   │  │  Key: Am | MP3 | 8.2 MB   │   │
│  │             │  │                           │   │
│  │   [Glow]    │  │  ████████████░░░░ 2:45    │   │
│  │   Effect    │  │  00:45 / 04:32            │   │
│  │             │  │                           │   │
│  │             │  │  [MP3] [Artwork]          │   │
│  └─────────────┘  └──────────────────────────┘   │
│                                                    │
└────────────────────────────────────────────────────┘
│  Control Bar (fixed bottom)                       │
│  ┌──────┬──────┬──────┬──────┬──────┬──────┐     │
│  │  ❤️  │  ❤️  │  📌  │  🚫  │  ❌  │  ⏭️  │     │
│  │ Like │ Like │ Keep │ Keep │Disli-│ Skip │     │
│  │ +Art │  L   │  K   │ NoArt│  ke  │  S   │     │
│  │  A   │      │      │  X   │  D   │      │     │
│  └──────┴──────┴──────┴──────┴──────┴──────┘     │
│  ┌──────┬──────┐                                  │
│  │  🔄  │  🚪  │                                  │
│  │Replay│ Quit │                                  │
│  │  R   │  Q   │                                  │
│  └──────┴──────┘                                  │
│  Use keyboard shortcuts or click buttons          │
└────────────────────────────────────────────────────┘
```

### 3. Summary Screen

```
┌────────────────────────────────────────────────────┐
│                                                    │
│                      🏆                            │
│                                                    │
│              Session Complete! 🎉                  │
│                                                    │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│  │    ❤️    │ │    ❌    │ │    ⏭️    │          │
│  │  Liked   │ │ Disliked │ │ Skipped  │          │
│  │    15    │ │     3    │ │     2    │          │
│  └──────────┘ └──────────┘ └──────────┘          │
│                                                    │
│  ┌──────────────────────────────────────────────┐ │
│  │           Like Rate                          │ │
│  │             75%                              │ │
│  │    (gradient purple to pink)                 │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
│         Processed 20 tracks                        │
│                                                    │
│  ┌──────────────────────────────────────────────┐ │
│  │     🔄 Start New Session                     │ │
│  └──────────────────────────────────────────────┘ │
│                                                    │
│   ✨ Your library is looking cleaner! ✨         │
│                                                    │
└────────────────────────────────────────────────────┘
```

## Animation Details

### Entry Animations
- **Splash Screen**: Logo scales in with spring animation
- **Cards**: Fade in with slight upward movement
- **Buttons**: Scale on hover (1.05x)

### During Playback
- **Track Change**: Slide out left, new track slides in from right
- **Artwork**: Pulse glow effect when playing
- **Progress Bar**: Smooth filling animation
- **Stats**: Count-up animation on value change

### Button Interactions
- **Hover**: Slight scale up + glow effect
- **Click**: Brief scale down (press effect)
- **After Decision**: Brief flash of button color

### Progress Indicators
- **Stats Bar Progress**: Gradient fill from purple to pink
- **Track Progress**: Smooth transition as track plays
- **Loading**: Spinning gradient circle

## Responsive Behavior

### Window Sizes

**Minimum (1000x700):**
- Stacked layout
- Smaller artwork (300px)
- Condensed stats

**Comfortable (1200x800):**
- Side-by-side layout
- Standard artwork (400px)
- Full stats display

**Large (1600x900+):**
- Spacious layout
- Large artwork (500px)
- Extended metadata

## Visual Feedback

### Actions
- ✅ **Like**: Green flash + heart animation
- ❌ **Dislike**: Red flash + X animation
- 📌 **Keep**: Blue flash + pin animation
- ⏭️ **Skip**: Gray flash + forward animation
- 🔄 **Replay**: Orange flash + rotate animation

### States
- 🎵 **Playing**: Pulsing artwork border
- ⏸️ **Paused**: Static artwork
- 📥 **Loading**: Spinner overlay
- ⚠️ **Error**: Red border + error icon

## Typography

```
Headings:     Inter Bold, 2rem-4rem
Body Text:    Inter Regular, 1rem
Labels:       Inter Medium, 0.875rem
Buttons:      Inter Semibold, 0.875rem
Stats:        Inter Bold, 1.5rem-3rem
```

## Spacing System

```
xs:  0.25rem (4px)
sm:  0.5rem  (8px)
md:  1rem    (16px)
lg:  1.5rem  (24px)
xl:  2rem    (32px)
2xl: 3rem    (48px)
```

## Icon Usage

```
Lucide Icons (24px standard):
- Music       🎵  Track/audio indicator
- Heart       ❤️  Like action
- HeartOff    💔  Like without art
- Pin         📌  Keep in place
- X           ❌  Dislike action
- SkipForward ⏭️  Skip action
- RotateCcw   🔄  Replay action
- LogOut      🚪  Quit action
- Folder      📁  Folder selection
- Sparkles    ✨  Magic/gamification
- Trophy      🏆  Success/completion
```

## Accessibility

- All buttons have clear labels
- Keyboard shortcuts displayed
- High contrast text
- Focus indicators on interactive elements
- Semantic HTML structure

## Dark Theme

The app uses a carefully crafted dark theme:
- Easy on eyes during long sessions
- Purple/pink accents for visual interest
- Good contrast ratios (WCAG AA compliant)
- Subtle gradients for depth

---

This visual design makes library cleaning feel less like work and more like playing a game! 🎮


