# Fix: Folder Selection Hanging

## The Issue

The native folder dialog was hanging because:
1. The dialog API wasn't fully enabled in Tauri config
2. The command needs to be async to prevent blocking

## What I Fixed

### 1. Enabled Full Dialog API
Changed `tauri.conf.json`:
```json
"dialog": {
  "all": true  // Was: "open": true, "save": false
}
```

### 2. Made Command Async
The `select_folder` command is now async to prevent UI blocking.

## Rebuild Required

After these changes, you need to rebuild:

```bash
# Stop any running dev server (Ctrl+C)

# Rebuild and run
pnpm tauri:dev
```

## Alternative: Use Tauri Dialog from Frontend

If the backend dialog still hangs, we can use the frontend dialog API instead:

```typescript
// lib/tauri.ts - Alternative implementation
import { open } from '@tauri-apps/api/dialog';

export async function selectFolder(title: string): Promise<string | null> {
  const selected = await open({
    directory: true,
    multiple: false,
    title: title,
  });
  
  if (Array.isArray(selected)) {
    return selected[0] || null;
  }
  
  return selected;
}
```

This uses the dialog API from the frontend instead of backend, which can be more reliable.

## Testing

After rebuilding, test the folder selection:
1. Click "Select folder..."
2. Native dialog should appear
3. Select a folder
4. Path should appear in UI

If it still hangs, let me know and I'll switch to the frontend dialog approach!


