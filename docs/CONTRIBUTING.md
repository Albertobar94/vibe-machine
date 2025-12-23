# Contributing to Vibe Machine

Thank you for your interest in contributing to Vibe Machine! This document provides guidelines and instructions for contributing.

## Development Setup

1. **Fork and clone the repository**

   ```bash
   git clone https://github.com/yourusername/VibeMachine.git
   cd VibeMachine
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Run in development mode**
   ```bash
   pnpm tauri:dev
   ```

## Project Structure

```
VibeMachine/
├── app/                      # Next.js app (pages, layouts)
├── components/               # React components
│   ├── ui/                  # shadcn/ui components
│   └── *.tsx                # Feature components
├── lib/                     # Shared utilities
│   ├── tauri.ts            # Backend API wrapper
│   ├── keyboard.ts         # Keyboard shortcuts
│   ├── utils.ts            # Helpers
│   └── types.ts            # TypeScript types
├── src-tauri/              # Rust backend
│   ├── src/
│   │   ├── main.rs         # Entry point
│   │   ├── audio.rs        # Audio metadata
│   │   ├── history.rs      # History tracking
│   │   └── file_ops.rs     # File operations
│   ├── Cargo.toml          # Rust dependencies
│   └── tauri.conf.json     # Tauri configuration
└── public/                 # Static assets
```

## Code Style

### TypeScript/React

- Use functional components with hooks
- Follow ESLint rules (run `pnpm lint`)
- Use TypeScript strictly (no `any` types)
- Follow existing component patterns
- Keep components focused and single-purpose

### Rust

- Follow `cargo fmt` formatting
- Use `cargo clippy` for linting
- Write descriptive error messages
- Handle errors properly (no unwrap in production code)

### CSS/Tailwind

- Use Tailwind utility classes
- Follow shadcn/ui patterns for components
- Keep responsive design in mind
- Use CSS variables for theming

## Adding New Features

### Frontend Feature

1. **Create component**

   ```tsx
   // components/my-feature.tsx
   "use client";

   export function MyFeature() {
     // Component code
   }
   ```

2. **Add types if needed**

   ```typescript
   // lib/types.ts
   export interface MyFeatureData {
     // Type definition
   }
   ```

3. **Integrate into app**
   ```tsx
   // app/page.tsx or appropriate component
   import { MyFeature } from "@/components/my-feature";
   ```

### Backend Feature

1. **Add Rust function**

   ```rust
   // src-tauri/src/my_module.rs
   #[tauri::command]
   pub fn my_command(arg: String) -> Result<String, String> {
       // Implementation
   }
   ```

2. **Register command**

   ```rust
   // src-tauri/src/main.rs
   mod my_module;
   use my_module::my_command;

   fn main() {
       tauri::Builder::default()
           .invoke_handler(tauri::generate_handler![
               my_command,
               // ... other commands
           ])
           // ...
   }
   ```

3. **Add TypeScript wrapper**
   ```typescript
   // lib/tauri.ts
   export async function myCommand(arg: string): Promise<string> {
     return invoke("my_command", { arg });
   }
   ```

## Testing

### Manual Testing

1. Run the app in development mode
2. Test all user flows
3. Check different file formats
4. Verify error handling

### Automated Testing (future)

- Unit tests for utility functions
- Integration tests for Tauri commands
- E2E tests for critical user flows

## Commit Guidelines

Use conventional commits:

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting)
- `refactor:` - Code refactoring
- `test:` - Adding tests
- `chore:` - Maintenance tasks

Examples:

```
feat: add BPM filter to track scanning
fix: resolve artwork loading issue on Windows
docs: update installation instructions
```

## Pull Request Process

1. **Create a feature branch**

   ```bash
   git checkout -b feature/my-feature
   ```

2. **Make your changes**
   - Write clean, documented code
   - Follow code style guidelines
   - Test thoroughly

3. **Commit your changes**

   ```bash
   git add .
   git commit -m "feat: add my feature"
   ```

4. **Push to your fork**

   ```bash
   git push origin feature/my-feature
   ```

5. **Create Pull Request**
   - Provide clear description
   - Reference any related issues
   - Include screenshots if UI changes

## Bug Reports

When reporting bugs, include:

- **Description**: Clear description of the issue
- **Steps to Reproduce**: How to reproduce the bug
- **Expected Behavior**: What should happen
- **Actual Behavior**: What actually happens
- **Environment**: OS, app version
- **Screenshots**: If applicable
- **Logs**: Console output or error messages

## Feature Requests

When requesting features:

- **Use Case**: Why is this feature needed?
- **Proposed Solution**: How should it work?
- **Alternatives**: Other approaches considered?
- **Additional Context**: Screenshots, mockups, etc.

## Code Review

All contributions go through code review:

- Be respectful and constructive
- Address review comments promptly
- Be open to suggestions
- Ask questions if unclear

## Architecture Guidelines

### Component Responsibilities

**Keep components focused:**

- One responsibility per component
- Extract reusable logic into hooks
- Separate UI from business logic

**Example - Good:**

```tsx
// components/track-display.tsx - Displays track info
// components/audio-player.tsx - Handles playback
// hooks/use-audio.ts - Audio logic
```

**Example - Bad:**

```tsx
// components/track-display.tsx - Does everything
```

### State Management

- Use local state (`useState`) when possible
- Lift state only when necessary
- Use `useRef` for DOM references
- Avoid prop drilling (use context if needed)

### Error Handling

**Frontend:**

```typescript
try {
  const result = await tauriCommand();
  // Handle success
} catch (error) {
  console.error("Failed:", error);
  // Show user-friendly message
}
```

**Backend:**

```rust
#[tauri::command]
pub fn my_command() -> Result<String, String> {
    something_that_might_fail()
        .map_err(|e| format!("Failed to do thing: {}", e))
}
```

## Performance Guidelines

- Lazy load components when possible
- Optimize images and assets
- Minimize re-renders
- Use memoization for expensive operations
- Profile before optimizing

## Accessibility

- Use semantic HTML
- Provide keyboard navigation
- Include ARIA labels where needed
- Test with screen readers
- Maintain good color contrast

## Documentation

When adding features:

- Update README.md if needed
- Add JSDoc comments for complex functions
- Update ARCHITECTURE.md for significant changes
- Include inline comments for tricky code

## Questions?

If you have questions:

- Check existing documentation
- Look at similar code in the project
- Open a discussion on GitHub
- Ask in pull request comments

## License

By contributing, you agree that your contributions will be licensed under the same license as the project (MIT).

---

Thank you for contributing to Vibe Machine! 🎵
