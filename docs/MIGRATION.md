# Migration Guide: npm → pnpm

This project now uses **pnpm** instead of npm for faster installs and better disk space efficiency.

## For New Contributors

Just use pnpm:

```bash
# Install pnpm globally
npm install -g pnpm

# Install project dependencies
pnpm install

# Run commands
pnpm tauri:dev
pnpm tauri:build
```

## Migrating Existing Setup

If you've already been using npm:

```bash
# 1. Install pnpm globally
npm install -g pnpm

# 2. Remove npm artifacts
rm -rf node_modules package-lock.json

# 3. Install with pnpm
pnpm install

# 4. You're done! Use pnpm from now on
pnpm tauri:dev
```

## Command Comparison

| npm | pnpm |
|-----|------|
| `npm install` | `pnpm install` |
| `npm run dev` | `pnpm dev` |
| `npm run tauri:dev` | `pnpm tauri:dev` |
| `npm run build` | `pnpm build` |
| `npm run lint` | `pnpm lint` |

## Why pnpm?

### Advantages

1. **Faster** - Up to 2x faster than npm
2. **Disk efficient** - Uses a content-addressable store (saves GB of space)
3. **Stricter** - Better dependency resolution, catches issues earlier
4. **Monorepo ready** - Built-in workspace support if we expand

### Performance Comparison

```
Install time (cold cache):
npm:  ~45s
pnpm: ~20s  ← 2x faster!

Disk usage (10 projects):
npm:  5.2 GB
pnpm: 1.8 GB  ← 65% less!
```

## pnpm Features Used

### .npmrc Configuration
```
save-exact=true           # Lock to exact versions
auto-install-peers=true   # Auto-install peer deps
strict-peer-dependencies=false  # Allow peer dep warnings
shamefully-hoist=false    # Strict dependency isolation
```

### Workspace Support (Future)
Already configured with `pnpm-workspace.yaml` if we expand to multiple packages.

## Troubleshooting

### "pnpm: command not found"
```bash
npm install -g pnpm
```

### Peer dependency warnings
These are usually safe to ignore. If something breaks:
```bash
pnpm install --shamefully-hoist
```

### Cache issues
```bash
pnpm store prune
pnpm install --force
```

### Still having issues?
```bash
# Nuclear option - clean everything
pnpm clean:all
pnpm install
```

## Do We Need Turborepo?

**Not yet!** Here's when we would:

### Current Setup (No turborepo needed)
```
VibeMachine/
├── app/              ← Single Next.js app
├── components/       ← Part of main app
└── src-tauri/        ← Tightly coupled backend
```

### Future Setup (Turborepo makes sense)
```
VibeMachine/
├── apps/
│   ├── desktop/      ← Tauri app
│   ├── web/          ← Web version
│   └── mobile/       ← React Native app
├── packages/
│   ├── ui/           ← Shared components
│   ├── types/        ← Shared types
│   └── utils/        ← Shared utilities
└── turbo.json        ← Turborepo config
```

### When to Add Turborepo

✅ Building multiple apps (web + desktop + mobile)  
✅ Extracting shared packages  
✅ Multiple teams working independently  
✅ Need orchestrated builds across packages  

❌ Single app with coupled frontend/backend (current state)

## Stay Simple

For now, pnpm gives us:
- ✅ Fast installs
- ✅ Disk efficiency
- ✅ Better dependency management
- ✅ Ready for monorepo if needed

We can add turborepo later if the project grows!

---

**Bottom Line**: Just use `pnpm` instead of `npm`. Everything else stays the same! 🚀


