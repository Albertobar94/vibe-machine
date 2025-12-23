# Performance Refactor: Sub-200ms Track Transitions

## Goal

Achieve <200ms total time from keydown to new track audio playing.

## Current Performance Analysis

### Timeline Breakdown (Current State)

Based on timing logs, here's where time is spent:

| Phase                                | Current Time                   | Target        |
| ------------------------------------ | ------------------------------ | ------------- |
| Keydown → handleDecision complete    | 1-2ms                          | ✅ Keep       |
| React re-render (metadata + artwork) | ~5-10ms                        | ✅ Keep       |
| audio.load() call                    | ~1-15ms                        | ✅ Keep       |
| **loadedmetadata event**             | **400-700ms**                  | ❌ Bottleneck |
| canplay event                        | +10-100ms after loadedmetadata | -             |
| audio.play() resolved                | +5-10ms after canplay          | -             |
| **TOTAL**                            | **~500-800ms**                 | **<200ms**    |

### Root Cause

The `loadedmetadata` event takes 400-700ms because:

1. Tauri's `asset://` protocol reads the file from disk
2. Browser parses audio file headers to get duration/format
3. This is synchronous I/O blocking the audio element

## Solution: Audio Preloading

### Strategy: Preload Next Audio File

Just like we prefetch metadata and artwork, we need to **preload the audio element** for the next track.

### Implementation Plan

#### 1. Add Second Audio Element for Preloading

```tsx
// In PlayerInterface
const audioRef = useRef<HTMLAudioElement>(null);        // Current playing
const preloadAudioRef = useRef<HTMLAudioElement>(null); // Next track preloaded

// In JSX
<audio ref={audioRef} preload="auto" />
<audio ref={preloadAudioRef} preload="auto" style={{ display: 'none' }} />
```

#### 2. Preload Next Track's Audio in Background

```tsx
// When current track starts playing, preload next track
useEffect(() => {
  const nextTrack = tracks[currentIndex + 1];
  if (!nextTrack || !preloadAudioRef.current) return;

  const preloadAudio = preloadAudioRef.current;
  preloadAudio.src = `asset://localhost/${encodeURIComponent(nextTrack)}`;
  preloadAudio.load(); // Starts loading in background

  // Optional: Listen for preload completion
  preloadAudio.addEventListener(
    "canplay",
    () => {
      console.log("[PRELOAD] Next track ready");
    },
    { once: true }
  );
}, [tracks, currentIndex]);
```

#### 3. Swap Audio Elements on Decision

```tsx
const handleDecision = useCallback((decision) => {
  // ... existing logic ...

  // Instead of loading new audio, swap the refs
  if (preloadAudioRef.current?.src.includes(tracks[nextIndex])) {
    // Preloaded audio is ready - swap it
    const temp = audioRef.current;
    audioRef.current = preloadAudioRef.current;
    preloadAudioRef.current = temp;

    // Start playing immediately (already loaded!)
    audioRef.current.play();

    // Start preloading the NEXT next track
    preloadAudioRef.current.src = `asset://localhost/${encodeURIComponent(tracks[nextIndex + 1])}`;
    preloadAudioRef.current.load();
  }
}, [...]);
```

### Expected Performance After Refactor

| Phase                             | Time         |
| --------------------------------- | ------------ |
| Keydown → handleDecision complete | 1-2ms        |
| Audio swap (already loaded)       | <1ms         |
| audio.play()                      | <5ms         |
| **TOTAL**                         | **<10ms** ✅ |

## Alternative Approaches Considered

### A. Web Audio API with ArrayBuffer

- Pros: Full control, can decode in advance
- Cons: Complex, no native controls, memory heavy

### B. Multiple Hidden Audio Elements Pool

- Pros: Simple, works with native audio
- Cons: Memory usage for large files
- **Selected for MVP**

### C. Service Worker Audio Caching

- Pros: Persistent cache, works offline
- Cons: Complex setup, cache management

## Files to Modify

1. **`features/player/components/player-interface.tsx`**
   - Add preload audio ref
   - Add preload effect
   - Modify handleDecision to use preloaded audio

2. **`features/player/components/track-display.tsx`**
   - Accept preloaded audio element as prop (optional)
   - Skip loading if audio already loaded

3. **`lib/keyboard.ts`**
   - No changes needed (already optimized)

## Implementation Checklist

- [ ] Add second audio element for preloading
- [ ] Add useEffect to preload next track when current starts
- [ ] Track preload status (loading/ready/error)
- [ ] Modify handleDecision to swap audio elements
- [ ] Update TrackDisplay to use pre-swapped audio
- [ ] Add error handling for preload failures
- [ ] Test with various file sizes (small/large MP3s)
- [ ] Clean up timing logs after verification

## Rollback Plan

If preloading causes issues (memory, playback glitches):

1. Revert to current single-audio approach
2. Keep metadata/artwork prefetching
3. Accept ~500ms transition time

## Memory Considerations

- Audio element preloading loads ~5-10MB per track
- Only one track preloaded at a time
- Previous preload discarded on transition
- Acceptable for desktop app with 8GB+ RAM

## Success Metrics

- [ ] Keydown to audio.play() < 200ms
- [ ] No audio glitches during transition
- [ ] No memory leaks over 100+ transitions
- [ ] Works with files up to 50MB
