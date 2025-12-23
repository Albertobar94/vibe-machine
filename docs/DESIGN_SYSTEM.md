# Vibe Machine Design System

This document outlines the design tokens, utilities, and patterns used across the Vibe Machine application.

## Theme System

The app supports multiple color themes via CSS custom properties. Themes are defined in `lib/themes.ts` and applied dynamically.

### Available Themes

| Theme         | Primary Color      | Description                 |
| ------------- | ------------------ | --------------------------- |
| Rave          | `#a3e635` (Lime)   | Classic lime green on black |
| Neon Pink     | `#ec4899` (Pink)   | Hot pink rave vibes         |
| Electric Blue | `#3b82f6` (Blue)   | Cyberpunk blue glow         |
| Sunset        | `#f97316` (Orange) | Warm orange vibes           |
| Toxic         | `#22c55e` (Green)  | Radioactive green glow      |
| Purple Haze   | `#a855f7` (Purple) | Deep purple aesthetic       |
| Monochrome    | `#ffffff` (White)  | Clean black and white       |

### CSS Custom Properties

All theme colors are exposed as CSS variables:

```css
--theme-bg           /* Main background color */
--theme-bg-card      /* Card/container background */
--theme-bg-overlay   /* Overlay/modal background */
--theme-primary      /* Primary accent color */
--theme-primary-rgb  /* Primary color as RGB (for opacity) */
--theme-secondary    /* Secondary color */
--theme-secondary-rgb
--theme-success      /* Success state color */
--theme-success-rgb
--theme-danger       /* Danger/error color */
--theme-danger-rgb
--theme-text         /* Main text color */
--theme-text-secondary
--theme-text-muted   /* Muted/subdued text */
--theme-border       /* Border color */
--theme-border-light /* Light border variant */
```

## Tailwind Utilities

Custom Tailwind utilities are defined in `tailwind.config.ts` to work with the theme system.

### Background Colors

```tsx
// Solid backgrounds
bg - theme; // var(--theme-bg)
bg - theme - card; // var(--theme-bg-card)
bg - theme - overlay; // var(--theme-bg-overlay)
bg - theme - primary - solid; // var(--theme-primary)
bg - theme - secondary - solid;
bg - theme - success - solid;
bg - theme - danger - solid;

// Primary with opacity
bg - theme - primary - 8; // rgba(var(--theme-primary-rgb), 0.08)
bg - theme - primary - 10; // rgba(var(--theme-primary-rgb), 0.1)
bg - theme - primary - 15; // rgba(var(--theme-primary-rgb), 0.15)
bg - theme - primary - 20; // rgba(var(--theme-primary-rgb), 0.2)
bg - theme - primary - 30; // rgba(var(--theme-primary-rgb), 0.3)

// Success/Danger with opacity
bg - theme - success - 10;
bg - theme - success - 15;
bg - theme - danger - 10;
bg - theme - danger - 15;
```

### Text Colors

```tsx
text - theme; // var(--theme-text)
text - theme - primary; // var(--theme-primary)
text - theme - secondary; // var(--theme-text-secondary)
text - theme - muted; // var(--theme-text-muted)
text - theme - success; // var(--theme-success)
text - theme - danger; // var(--theme-danger)
```

### Border Colors

```tsx
border - theme; // var(--theme-border)
border - theme - light; // var(--theme-border-light)
border - theme - primary; // var(--theme-primary)
border - theme - primary - 20;
border - theme - primary - 30;
border - theme - success - 20;
border - theme - success - 30;
border - theme - danger - 30;
```

### Shadows

```tsx
shadow - theme - primary; // Primary color shadow (light)
shadow - theme - primary - md; // Primary color shadow (medium)
shadow - theme - primary - featured; // Large glowing shadow
shadow - theme - success;
shadow - theme - danger;
```

### Gradients

```tsx
bg - gradient - to - t - theme; // Fade to theme background (bottom to top)
bg - gradient - theme - primary; // Primary gradient (top-left to bottom-right)
bg - radial - glow - primary; // Radial glow effect
```

### Special Utilities

```tsx
ring - theme - primary; // Focus ring with theme primary color
backdrop - modal; // Modal backdrop (blur + dark overlay)
```

## Typography

### Font Families

- **Sans**: Space Grotesk (`--font-sans`)
- **Mono**: JetBrains Mono (`--font-mono`)

### Text Sizes Used

| Class       | Use Case                   |
| ----------- | -------------------------- |
| `text-xs`   | Hints, shortcuts, metadata |
| `text-sm`   | Secondary info, labels     |
| `text-base` | Body text                  |
| `text-lg`   | Section headers            |
| `text-xl`   | Modal titles               |
| `text-2xl`  | Page headers               |
| `text-3xl`  | Hero titles                |

### Font Weights

- `font-medium` - Labels, buttons
- `font-semibold` - Emphasis
- `font-bold` - Headers, important text

## Spacing

The app uses Tailwind's default spacing scale. Common patterns:

| Pattern | Value | Use Case             |
| ------- | ----- | -------------------- |
| `gap-2` | 8px   | Tight element groups |
| `gap-3` | 12px  | Button groups        |
| `gap-4` | 16px  | Section spacing      |
| `p-4`   | 16px  | Card padding         |
| `p-6`   | 24px  | Modal content        |
| `p-8`   | 32px  | Large sections       |

## Border Radius

| Class          | Use Case                    |
| -------------- | --------------------------- |
| `rounded-lg`   | Buttons, inputs             |
| `rounded-xl`   | Cards, modals               |
| `rounded-2xl`  | Large cards, action buttons |
| `rounded-full` | Circular elements, badges   |

## Component Patterns

### Cards

```tsx
<Card className="bg-theme-card backdrop-blur-xl border-theme">
  <CardContent className="p-6">{/* Content */}</CardContent>
</Card>
```

### Primary Buttons

```tsx
<Button className="text-black bg-theme-primary-solid">Action</Button>
```

### Ghost/Outline Buttons

```tsx
<Button variant="outline" className="bg-white/[0.03] border-theme">
  Secondary Action
</Button>
```

### Action Buttons (CVA)

The `ActionButton` component uses Class Variance Authority for variants:

```tsx
<ActionButton
  icon={<Heart />}
  label="Like"
  shortcut="A"
  variant="primary" // primary | success | secondary | danger | muted | ghost
  size="lg" // sm | md | lg | xl | compact | compactPrimary
  featured // Adds glow effect
/>
```

### Modal Pattern

```tsx
<AnimatePresence>
  {isOpen && (
    <>
      {/* Backdrop */}
      <motion.div className="fixed inset-0 z-50 backdrop-modal" />

      {/* Modal */}
      <motion.div className="rounded-2xl border bg-theme border-theme">
        {/* Header */}
        <header className="border-b border-theme">
          <div className="bg-theme-primary-15">
            <Icon className="text-theme-primary" />
          </div>
        </header>

        {/* Content */}
        <div className="p-6">{/* ... */}</div>
      </motion.div>
    </>
  )}
</AnimatePresence>
```

## Animation

### Framer Motion Patterns

**Enter/Exit:**

```tsx
initial={{ opacity: 0, scale: 0.95 }}
animate={{ opacity: 1, scale: 1 }}
exit={{ opacity: 0, scale: 0.95 }}
```

**Hover/Tap:**

```tsx
whileHover={{ scale: 1.05 }}
whileTap={{ scale: 0.95 }}
```

**Stagger Children:**

```tsx
transition={{ delay: index * 0.05 }}
```

### Tailwind Animations

```tsx
animate - spin; // Loading spinners
animate - pulse; // Skeleton loading
transition - all; // Smooth transitions
transition - colors; // Color-only transitions
```

## Accessibility

### Focus States

All interactive elements use:

```tsx
focus:outline-none focus:ring-2 ring-theme-primary
```

### ARIA Patterns

- Modals: `role="dialog" aria-modal="true" aria-labelledby="title-id"`
- Buttons with shortcuts: `aria-label="Action (Shortcut)"`
- Progress: `role="slider" aria-valuemin aria-valuemax aria-valuenow`

### Keyboard Navigation

- `Tab` for focus navigation
- `Escape` to close modals
- Single-key shortcuts for actions (A, D, S, etc.)

## File Structure

```
components/ui/           # Base UI components (shadcn + custom)
  action-button.tsx      # CVA-based action button
  button.tsx             # Base button (shadcn)
  card.tsx               # Card components (shadcn)

features/                # Feature-specific components
  player/components/     # Player UI (control-buttons, track-display, etc.)
  session/components/    # Session UI (folder-selector, stats-bar, etc.)
  settings/components/   # Settings UI (settings-modal, history-view)

lib/
  themes.ts              # Theme definitions
  utils.ts               # cn() helper for class merging

tailwind.config.ts       # Custom theme utilities plugin
```
