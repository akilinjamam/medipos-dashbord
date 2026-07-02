# Dark Theme Architecture — medipos-dashboard

How light/dark theming works in the dashboard, and the flow from an OS setting or a
button click all the way to the pixels on screen.

---

## Overview

Theming is **class-based** and **CSS-variable driven**:

- Tailwind is configured for `darkMode: ['class']` — dark styles activate only when a
  `.dark` class is present on the `<html>` element.
- Every color is a CSS variable (e.g. `--background`). Two palettes are defined: light
  under `:root`, dark under `.dark`.
- A single React hook, `useTheme`, decides the current theme, applies/removes the `.dark`
  class on `<html>`, and persists the choice.
- Components never hardcode colors or write `dark:` variants — they use semantic utilities
  like `bg-background` / `text-foreground`, which resolve to whichever palette is active.

One class on `<html>` re-themes the entire app.

---

## Architecture at a glance — the 3-layer chain

Every color travels through three files. Example for `background`:

```
Layer 1                        Layer 2                                Layer 3
src/index.css                  tailwind.config.js                     any *.tsx page
------------                   ------------------                     --------------
--background: 0 0% 100%   →    background: 'hsl(var(--background))' →  className="bg-background"
(raw HSL numbers,              (maps a color NAME to the var,          (utility class Tailwind
 per theme)                     wrapped in hsl())                       generated from the name)
```

- **Layer 1** holds the actual value, and only the value differs between light and dark.
- **Layer 2** registers the name with Tailwind. Naming it `background` makes Tailwind
  generate `bg-background`, `text-background`, `border-background`, etc.
- **Layer 3** is where you consume it. The color name is the suffix; the property is the
  prefix (`bg-`, `text-`, `border-`).

---

## File responsibilities

| File | Role |
|---|---|
| `tailwind.config.js` | `darkMode: ['class']`; maps color names (`background`, `foreground`, `border`, `card`, `primary`, `muted`, …) to `hsl(var(--…))`. |
| `src/index.css` | Defines both palettes: `:root { … }` (light) and `.dark { … }` (dark). Also applies `border-border` and `bg-background text-foreground` globally in `@layer base`. |
| `src/components/theme/useTheme.ts` | The brain. `getInitial()` picks the starting theme (localStorage → OS). A `useEffect` applies the `.dark` class to `<html>` and persists the choice. Exposes `{ theme, setTheme, toggle }`. |
| `src/components/layout/Topbar.tsx` | The UI control — a Sun/Moon icon button wired to `useTheme().toggle`. |
| Any page/component | Consumes themed utilities (`bg-background`, `text-foreground`, `border-border`, …). No `dark:` classes required. |

---

## Flow 1 — First page load

What decides the theme the very first time the app renders.

```
App mounts
   │
   ▼
useState(getInitial)   ← runs ONCE, lazily, to seed `theme`
   │
   ▼
getInitial()
   ├─ localStorage['medipos-theme'] set?  ──yes──►  use that ('light' | 'dark')
   │
   └─ no (first-ever visit)
          │
          ▼
      window.matchMedia('(prefers-color-scheme: dark)').matches
          ├─ true  ──►  'dark'      (OS is in dark mode)
          └─ false ──►  'light'     (OS is in light mode)
   │
   ▼
theme is now seeded  →  useEffect runs (after first paint)
   │
   ├─ document.documentElement.classList.toggle('dark', theme === 'dark')
   │        → adds/removes `.dark` on <html>
   │
   └─ localStorage.setItem('medipos-theme', theme)
   │
   ▼
.dark CSS variables take over (or don't)  →  every hsl(var(--…)) repaints
```

**Precedence:** a saved choice in `localStorage` always wins. The OS preference
(`matchMedia`) is used **only** when nothing is stored — i.e. on a genuine first visit.

---

## Flow 2 — User clicks the theme toggle

```
Topbar Sun/Moon button
   │  onClick
   ▼
toggle()                     ← from useTheme()
   │
   ▼
setTheme(t => t === 'dark' ? 'light' : 'dark')
   │  (state changes → React re-renders)
   ▼
useEffect fires (dependency [theme] changed)
   │
   ├─ classList.toggle('dark', theme === 'dark')   → <html> class updated
   └─ localStorage.setItem('medipos-theme', theme) → choice persisted
   │
   ▼
CSS variables swap  →  whole UI repaints in the new theme
```

Because the `.dark` class is forced to match `theme` (via the second `toggle` argument),
the DOM is always in sync with React state — the effect is idempotent no matter how many
times it runs.

---

## How colors reach a page

You write semantic utilities — never raw colors, never `dark:` variants:

```tsx
export function ExampleCard() {
  return (
    // bg-background: surface, text-foreground: readable text on it
    <div className="min-h-screen bg-background text-foreground p-8">
      {/* border-border: themed outline; bg-card: card surface */}
      <div className="max-w-md rounded-lg border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-card-foreground">Daily Sales</h2>
        <p className="mt-1 text-sm text-muted-foreground">Summary for today</p>
        <p className="mt-4 text-3xl font-bold text-foreground">৳ 12,450</p>
        {/* primary = brand teal; primary-foreground = readable text on teal */}
        <button className="mt-6 rounded-md bg-primary px-4 py-2 text-primary-foreground">
          View report
        </button>
      </div>
    </div>
  );
}
```

Note `border-border`: the first `border-` is the CSS property (border color), the second
`border` is the color name. It reads oddly but is correct.

There is **not one `dark:` class** above. In light mode `bg-background` is white; toggle to
dark and the same class paints near-black — because only the variable underneath changed.
That is the entire payoff: one toggle re-themes everything with zero per-component work.

Real usage in `src/components/layout/Topbar.tsx`:

```tsx
<header className="... border-b bg-background/95 ...">   {/* themed border + bg at 95% opacity */}
<p className="text-xs text-muted-foreground">Admin Dashboard</p>
```

---

## The `foreground` convention

`X` is a **surface** color; `X-foreground` is the **text/ink color guaranteed to read well
on that surface**. They're designed as a pair, so contrast stays correct in both themes.

| Surface | Its foreground | Use |
|---|---|---|
| `background` | `foreground` | page/panel + default text |
| `card` | `card-foreground` | card surface + its text |
| `primary` | `primary-foreground` | teal button + its label |
| `muted` | `muted-foreground` | muted area + dimmed text |
| `destructive` | `destructive-foreground` | red button + its label |

Rule of thumb: **fill with `bg-X`, put text on it with `text-X-foreground`** and legibility
is handled for you in every theme.

---

## Known limitations

1. **OS preference is read only once, at load.** `matchMedia()` is evaluated inside
   `getInitial()`, which runs only on the first render. If the OS theme changes while the
   tab is open, the dashboard won't react until reload.
   *Fix if desired:* attach `matchMedia(...).addEventListener('change', …)` and update the
   theme when there's no stored override.

2. **Brief light flash on cold load in dark mode.** The `.dark` class is applied inside a
   `useEffect`, which runs *after* the first paint. Since this is a Vite SPA (no SSR), a
   dark-mode user may see a one-frame light flash before React mounts.
   *Fix if desired:* add a tiny inline `<script>` in `index.html` that reads
   `localStorage['medipos-theme']` (falling back to `matchMedia`) and sets the `.dark`
   class on `<html>` before the app loads.

Both are intentional trade-offs for a simpler implementation; neither affects correctness
once the app has mounted.
