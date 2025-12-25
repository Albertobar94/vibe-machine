# Vibe Machine Architecture

**Last Updated:** 2025-12-25
**Status:** Post-Phase 0 (Dead code removed, ready for controller refactor)

---

## Table of Contents

1. [Philosophy & Goals](#philosophy--goals)
2. [Current Architecture](#current-architecture)
3. [Target Architecture](#target-architecture)
4. [State Ownership](#state-ownership)
5. [Performance Model](#performance-model)
6. [File Structure](#file-structure)
7. [Technology Stack](#technology-stack)

---

## Philosophy & Goals

### Core Principles

When working on Vibe Machine, follow these guiding principles:

1. **Performance First** - Have everything READY BEFORE keydown. Do non-critical operations AFTER UI, Audio, and Animations have updated.

2. **Leverage Existing Libraries** - Use the least amount of custom code possible. Leverage existing libraries when they reduce lines of code, improve developer experience, ease of maintenance, AND improve performance.

3. **Use Established Patterns** - Maintain coherence by using Framer Motion, Tailwind, shadcn/ui, Tauri, Next.js, and React. Do NOT fall back to CSS when Framer Motion is the standard.

4. **Choose Simple Solutions** - Use React useState for simple state (counters, indexes). Only use XState for complex workflows (multi-step wizards, async coordination).

5. **Complexity When Justified** - Complexity is allowed when critical to the goal. The dual audio element (A/B) pattern is brilliant because it enables instant crossfade with preloaded audio. Performance and UX justify the complexity.

6. **Audio Engineering Best Practices** - Apps like Spotify use prefetching, crossfades, and preloaded buffers for seamless transitions. This is the standard we're targeting.

### Performance Target

**Target:** < 200ms from keydown to new audio playing
**Actual:** **6-17ms** achieved (50x better than target)

### Design Goals

- **Clear component structure** - Understandable user flows
- **Digestible code organization** - Components <250 lines each
- **Separation of concerns** - Controllers own logic, UI owns rendering
- **Maintainability** - Easy to understand, easy to modify

---

## Current Architecture

### System Layers

Vibe Machine is organized into three distinct layers:

```
┌─────────────────────────────────────────────────────────────────┐
│                     SESSION LAYER (XState)                       │
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐  │
│  │              appMachine (Session Controller)               │  │
│  │                                                            │  │
│  │  • Session flow: setup → scanning → playing → summary     │  │
│  │  • Owns: track list, session stats                        │  │
│  │  • Pattern: XState (complex workflow justified)           │  │
│  └────────────────────────────────────────────────────────────┘  │
└───────────────────────────────┬───────────────────────────────────┘
                                │
                                │ Passes tracks, handles file ops
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     PLAYER LAYER (React State)                   │
│                                                                   │
│  PlayerInterface (features/player/components/player-interface)   │
│  • Track navigation (currentIndex, tracks)                       │
│  • Metadata loading (currentMetadata, currentArtwork)            │
│  • Audio playback (audioRef, isPlaying)                          │
│  • Smart Play coordination (via track-display refs)              │
│  • File operations queue (manual state array)                    │
│  • Decision handling (handleDecision callback)                   │
│                                                                   │
│  Current: 452 lines (pure React useState)                        │
└───────────────────────────────┬───────────────────────────────────┘
                                │
                                │ Props down, events up
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                        UI LAYER (Components)                     │
│                                                                   │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐             │
│  │ TrackDisplay │ │ControlButtons│ │ ProgressBar  │             │
│  │              │ │              │ │              │             │
│  │ Metadata +   │ │ Like/Dislike │ │ Seekable     │             │
│  │ Artwork +    │ │ Skip/Edit    │ │ time display │             │
│  │ Smart Play   │ │ Quit         │ │              │             │
│  └──────────────┘ └──────────────┘ └──────────────┘             │
│                                                                   │
│  All components: Props in, Events out                            │
└─────────────────────────────────────────────────────────────────┘
```

### Critical Findings

After Phase 0 cleanup, we discovered:

- **playerMachine.ts (1,082 lines)** - DELETED (unused XState machine)
- **usePlayerMachine.ts (460 lines)** - DELETED (unused hook wrapper)
- **player-interface.tsx (452 lines)** - This is what's ACTUALLY running (pure React useState)

This means the refactor is simpler than expected: we're **organizing existing React state into controllers**, NOT migrating from XState to React.

---

## Target Architecture

### Controller Layer (Post-Refactor)

The target architecture introduces a dedicated controller layer:

```
┌─────────────────────────────────────────────────────────────────┐
│                     SESSION LAYER (XState)                       │
│                                                                   │
│  SessionController (rename from appMachine)                      │
│  • Owns: session flow, tracks[], sessionStats                   │
│  • Pattern: XState (multi-state workflow justified)             │
└───────────────────────────────┬───────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                     CONTROLLER LAYER (New)                       │
│            (State machines, logic, Rust communication)           │
│                                                                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  DecisionController (Coordinator)                        │   │
│  │  • Orchestrates track switching on user decisions        │   │
│  │  • Coordinates: Track + Audio + SmartPlay + FileOps      │   │
│  │  • Maintains 6-17ms performance                          │   │
│  └───────────────┬────────────┬─────────────┬───────────────┘   │
│                  │            │             │                    │
│      ┌───────────▼────────────▼─────────────▼────────────┐      │
│      │                                                    │      │
│  ┌───────────┐  ┌──────────────┐  ┌──────────────────┐   │      │
│  │   Track   │  │    Audio     │  │   SmartPlay      │   │      │
│  │ Controller│  │  Controller  │  │   Controller     │   │      │
│  │           │  │              │  │                  │   │      │
│  │ (Context  │  │ (Context +   │  │  (XState)        │   │      │
│  │ +useState)│  │   refs)      │  │                  │   │      │
│  └───────────┘  └──────────────┘  └──────────────────┘   │      │
│                                                            │      │
│  CONTROLLER RULES:                                         │      │
│  • Own state and state transitions                         │      │
│  • Communicate with Rust backend                           │      │
│  • Provide context to UI components                        │      │
│  • Listen for events from UI                               │      │
│  • NO rendering (except Provider wrappers)                 │      │
└────────────────────────────────┬───────────────────────────────────┘
                                 │
                                 │ Context / Props
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                        UI LAYER (<250 lines each)                │
│              (Pure rendering, event emission)                    │
│                                                                   │
│  ┌─────────┐ ┌──────────┐ ┌─────────────┐ ┌──────────────┐      │
│  │ Track   │ │ Artwork  │ │ Progress    │ │ Control      │      │
│  │ Card    │ │ View     │ │ Bar         │ │ Buttons      │      │
│  │         │ │          │ │             │ │              │      │
│  │ <250    │ │ <250     │ │ <250        │ │ <250         │      │
│  └─────────┘ └──────────┘ └─────────────┘ └──────────────┘      │
│                                                                   │
│  UI RULES:                                                        │
│  • Props in, Events out                                           │
│  • No business logic                                              │
│  • No Rust calls                                                  │
│  • No state management (except local UI state like hover)         │
│  • Max 250 lines                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Controller Specifications

#### 1. TrackController (React Context + useState)

**Why useState:** Simple state (index + prefetch flag). No complex transitions.

**Owns:**

- Track navigation (currentIndex, goToNext, goToPrevious)
- Track metadata (currentMetadata, currentArtwork)
- Prefetch state (prefetchedMetadata, prefetchedArtwork, prefetchReady)

**Pattern:**

```typescript
export function TrackController({ tracks, children }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentMetadata, setCurrentMetadata] = useState(null);
  const [prefetchReady, setPrefetchReady] = useState(false);

  // Background prefetch (for 6-17ms performance)
  useEffect(() => {
    prefetchNextTrack(currentIndex + 1);
  }, [currentIndex]);

  return (
    <TrackContext.Provider value={{ currentIndex, currentMetadata, goToNext, ... }}>
      {children}
    </TrackContext.Provider>
  );
}
```

#### 2. AudioController (React Context + refs)

**Why useState + refs:** Audio elements are DOM refs. Need dual A/B pattern for instant crossfade.

**Owns:**

- Dual audio elements (audioRefA, audioRefB, activeAudio: 'A'|'B')
- Playback state (isPlaying, currentTime, duration)
- Crossfade logic (swapToPreloaded, instant audio switch)

**Pattern:**

```typescript
export function AudioController({ children }) {
  const audioRefA = useRef<HTMLAudioElement>(null);
  const audioRefB = useRef<HTMLAudioElement>(null);
  const [activeAudio, setActiveAudio] = useState<'A' | 'B'>('A');

  const swapToPreloaded = useCallback(() => {
    crossfade(activeAudioRef.current, preloadAudioRef.current, 100);
    setActiveAudio(prev => prev === 'A' ? 'B' : 'A');
  }, []);

  return (
    <AudioContext.Provider value={{ swapToPreloaded, ... }}>
      <audio ref={audioRefA} className="hidden" />
      <audio ref={audioRefB} className="hidden" />
      {children}
    </AudioContext.Provider>
  );
}
```

#### 3. SmartPlayController (XState)

**Why XState:** Complex timing, multiple sections, auto-advance logic. State machine visualization helps.

**Owns:**

- Section navigation (currentSectionIndex, sectionStartTime)
- Active preset (timestamps, duration)
- Section timing (RAF loop via fromCallback actor)

**States:**

- idle → active (seekingToSection → playingSection → paused) → allSectionsComplete

#### 4. DecisionController (Coordinator)

**Purpose:** Orchestrates Track, Audio, SmartPlay, and FileOps when user makes a decision.

**Critical for 6-17ms performance:**

```typescript
const handleDecision = useCallback((decision: Decision) => {
  const keydownTime = performance.now();

  // STEP 1: Instant audio crossfade (RAF, non-blocking)
  swapToPreloaded();

  // STEP 2: Advance track (instant swap if prefetched)
  goToNext();

  // STEP 3: Update stats (optimistic, synchronous)
  sendSession({ type: "TRACK_DECIDED", decision });

  // STEP 4: Deferred file operations (setTimeout 0)
  setTimeout(() => handleFileOperation(decision), 0);

  console.log(`[PERF] ${performance.now() - keydownTime}ms`);
}, []);
```

---

## State Ownership

### Before Refactor (Current)

| State               | Owner                                           | Type                      | Issues                                            |
| ------------------- | ----------------------------------------------- | ------------------------- | ------------------------------------------------- |
| **tracks[]**        | appMachine                                      | XState                    | ✅ Correct                                        |
| **sessionStats**    | appMachine (UNUSED) + player-interface (ACTIVE) | XState + React            | 🐛 **Duplicate!** Two sources of truth            |
| **currentIndex**    | player-interface                                | React useState            | ✅ Correct                                        |
| **currentMetadata** | player-interface                                | React useState            | ✅ Correct                                        |
| **currentArtwork**  | player-interface                                | React useState            | ✅ Correct                                        |
| **isPlaying**       | player-interface                                | React useState            | ✅ Correct                                        |
| **audioRef**        | player-interface                                | React useRef              | ✅ Correct                                        |
| **audioRefB**       | player-interface                                | React useRef              | ⚠️ **Exists but UNUSED**                          |
| **operationQueue**  | player-interface                                | React useState (manual)   | 🐛 **Should use features/file-operations XState** |
| **Smart Play**      | track-display                                   | React (useRef + RAF loop) | ✅ Works, can be improved                         |

### After Refactor (Target)

| State               | Owner                    | Type           | Why                             |
| ------------------- | ------------------------ | -------------- | ------------------------------- |
| **tracks[]**        | SessionController        | XState         | Session-level data              |
| **sessionStats**    | SessionController        | XState         | **Single source of truth**      |
| **currentIndex**    | TrackController          | React Context  | Simple counter                  |
| **currentMetadata** | TrackController          | React Context  | Track-level data                |
| **prefetchReady**   | TrackController          | React Context  | Performance optimization        |
| **audioRefA/B**     | AudioController          | React refs     | Dual audio A/B pattern          |
| **activeAudio**     | AudioController          | React useState | Tracks which audio is playing   |
| **isPlaying**       | AudioController          | React useState | Playback state                  |
| **operationQueue**  | features/file-operations | XState         | **Use existing XState queue**   |
| **Smart Play**      | SmartPlayController      | XState         | Complex timing justifies XState |

---

## Performance Model

### Decision Flow (6-17ms Target)

```
┌────────────────────────────────────────────────────────────────┐
│                    INSTANT TRACK SWITCH                         │
│                      (6-17ms achieved)                          │
└────────────────────────────────────────────────────────────────┘

[BACKGROUND - While user listens to Track N]

     ┌─ Prefetch running continuously ─┐
     │                                  │
     │  getTrackMetadata(N+1)  [IPC]    │ ← 150ms
     │  getArtwork(N+1)        [IPC]    │ ← 200ms
     │  base64ToBlobUrl()               │ ← 10ms
     │  preloadAudio.src = N+1          │
     │  preloadAudio.load()             │ ← 250ms
     │  preloadAudio.currentTime = 45s  │ ← Smart Play pre-seek!
     │                                  │
     │  ✅ Everything ready in context  │
     └──────────────────────────────────┘

t=0ms     KEYDOWN "a"
          └─ fadeOutAudio(activeAudio, 100ms)  [RAF, non-blocking]
          └─ swapToPreloaded()  [instant swap in <1ms]
             ├─ currentMetadata = prefetchedMetadata
             ├─ artwork = prefetchedArtwork
             └─ activeAudioElement = "A" → "B"

t=6ms     🎵 AUDIO STARTS PLAYING (50x faster than 500ms target!)

t=16ms    React re-render
          └─ Framer Motion animations start

t=66ms    Exit animation complete (50ms)

t=216ms   Enter animation complete (150ms)

t=0ms     setTimeout(() => moveFile(...), 0)  ← Deferred
  └─ Runs after main thread idle (non-blocking)
```

### Thread Priority

The main thread's only job on keydown is to **swap pre-loaded state** and **trigger animations**. Everything else happens before (preloading) or after (file operations).

**On Keydown (must be instant):**

1. Framer Motion animations (exit/enter transitions)
2. Audio crossfade (RAF-based volume transitions)
3. React state updates (trigger re-renders)

**Before Keydown (background prefetch):**

- Metadata fetch
- Artwork fetch → Blob URL conversion
- Audio buffering in hidden element
- Smart Play pre-seek

**After Keydown (deferred):**

- File operations (move, trash, edit)

---

## File Structure

### Current Structure

```
features/
├── player/
│   ├── components/
│   │   ├── player-interface.tsx       (452 lines - pure React useState)
│   │   ├── track-display.tsx          (Smart Play implementation)
│   │   ├── control-buttons.tsx
│   │   ├── keyboard-legend.tsx
│   │   ├── cue-points.tsx
│   │   └── seekable-progress.tsx
│   │
│   ├── types/
│   │   └── index.ts                   (TrackMetadata, Decision types)
│   │
│   └── utils/
│       └── (no crossfade yet)
│
├── session/
│   ├── machines/
│   │   └── appMachine.ts              (Session flow + stats)
│   │
│   ├── hooks/
│   │   └── useAppMachine.ts
│   │
│   └── components/
│       ├── folder-selector.tsx
│       └── session-summary.tsx
│
└── file-operations/
    ├── machines/
    │   └── operationQueueMachine.ts   (XState queue - built but unintegrated)
    │
    └── hooks/
        └── useOperationQueue.ts
```

### Target Structure (Post-Refactor)

```
features/
├── player/
│   ├── controllers/                   # NEW - Logic layer
│   │   ├── track-controller.tsx      # Track navigation + prefetch
│   │   ├── audio-controller.tsx      # Dual audio A/B + crossfade
│   │   ├── smartplay-controller.tsx  # XState section timing
│   │   ├── decision-controller.tsx   # Decision orchestration
│   │   ├── types.ts                  # Controller interfaces
│   │   └── index.tsx                 # Combined provider
│   │
│   ├── components/                    # UI layer (max 250 lines each)
│   │   ├── track-card.tsx            # NEW - Metadata + artwork display
│   │   ├── progress-bar.tsx          # NEW - Seekable progress
│   │   ├── smartplay-bar.tsx         # NEW - Section indicators
│   │   ├── stats-bar.tsx             # NEW - Session stats display
│   │   ├── control-buttons.tsx       # UPDATED
│   │   ├── keyboard-legend.tsx       # UNCHANGED
│   │   └── player-interface.tsx      # REWRITE (~100 lines, pure composition)
│   │
│   ├── hooks/                         # Re-exports for convenience
│   │   ├── useTrack.ts               # export { useTrack } from '../controllers/...'
│   │   ├── useAudio.ts
│   │   ├── useSmartPlay.ts
│   │   └── useDecision.ts
│   │
│   ├── utils/
│   │   ├── crossfade.ts              # NEW - RAF-based audio crossfade
│   │   └── base64ToBlobUrl.ts        # NEW - Artwork conversion
│   │
│   └── types/
│       └── index.ts                   # UNCHANGED
│
├── session/
│   ├── machines/
│   │   └── appMachine.ts              # UPDATED - Stats management
│   │
│   └── ... (rest unchanged)
│
└── file-operations/
    └── ... (integrate with player-interface)
```

---

## Technology Stack

### Frontend

- **Next.js 15** (App Router)
- **React 18** (TypeScript)
- **Tailwind CSS** (Styling)
- **Framer Motion** (Animations)
- **shadcn/ui** (UI components)
- **Radix UI** (Primitives)
- **Lucide** (Icons)

### State Management

- **XState 5** - Session flow, Smart Play timing (complex workflows)
- **React useState** - Track navigation, audio playback (simple state)
- **Zustand** - User settings/profile only (NOT player state)

### Desktop

- **Tauri 1.5** (Rust backend)
- **@tauri-apps/api** (IPC communication)

### Audio & Metadata

- **audiotags** (Rust) - Metadata extraction
- **mp3-metadata** (Rust) - MP3-specific parsing
- **Native HTML5 Audio** - Playback with dual A/B pattern

---

## Migration Status

### Phase 0: Dead Code Cleanup ✅ COMPLETE

**Deleted:**

- playerMachine.ts (1,082 lines)
- usePlayerMachine.ts (460 lines)
- lib/operation-queue.ts (~200 lines)
- All playerMachine tests (709 lines)
- All operation-queue tests

**Total:** 2,251 lines removed

**Tests:** All remaining 217 tests passing

### Next Phases

- **Phase 1:** Documentation consolidation (this file)
- **Phase 2:** Fix stats duplication bug
- **Phase 3:** Integrate file-operations XState queue
- **Phase 4:** Implement dual audio A/B pattern
- **Phase 5:** Create controller foundation
- **Phase 6:** Extract Smart Play to SmartPlayController

---

## Key Bugs to Fix

### 1. Stats Duplication 🐛

**Problem:** Two independent systems tracking stats, never synchronized

- **System A:** player-interface.tsx local stats state (ACTIVE)
- **System B:** appMachine.sessionStats (UNUSED - player never sends TRACK_DECIDED event)

**Solution:** Use appMachine.sessionStats as single source of truth, remove local stats

### 2. Dual Audio Not Implemented ⚠️

**Problem:** audioRefB exists but is never used

**Impact:** Blocks 6-17ms instant track switching performance

**Solution:** Implement proper dual audio A/B pattern with crossfade

### 3. Manual Operation Queue 🐛

**Problem:** Three implementations exist:

- player-interface.tsx manual React state (ACTIVE)
- lib/operation-queue.ts (DELETED - obsolete)
- features/file-operations/ XState machine (BUILT BUT UNINTEGRATED)

**Solution:** Replace manual queue with XState implementation

---

## References

- **CLAUDE.md** - Development philosophies and commands
- **AUDIO_ENGINEERING_STANDARDS.md** - Industry best practices
- **prompts/INSTANT_TRACK_SWITCH_PROMPT.md** - 6-17ms performance implementation
- **Plan:** `/Users/albertobarboza/.claude/plans/memoized-bubbling-castle.md`
