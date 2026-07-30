# CLAUDE.md

Project-specific guidance for AI coding agents.

<!-- ASTRYX:START -->
Astryx v0.1.6 · 149 components
CLI: run every command as `npx astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in your app entry e.g. main.tsx) — without these, components render unstyled:
  import "@astryxdesign/core/reset.css";
  import "@astryxdesign/core/astryx.css";

WORKFLOW — discover, don't guess. Before writing UI:
1. `astryx build "<idea>"` — START HERE: returns a kit (closest [page] + [block]s + [component]s). No args = full playbook.
2. `astryx template <name> [--skeleton]` — scaffold the [page]/[block]s it named, or study their layout. Templates are reference code.
3. `astryx component <Name>` — props + examples for every component you use.

RULES:
- No <div> — components do all layout/spacing. Full page → AppShell; sidebar nav → SideNav.
- Frame first: pick the shell (AppShell / Layout+LayoutPanel) and budget regions in px BEFORE writing content (`astryx docs layout`).
- Dense data = rows (Table, List/Item) edge-to-edge — never Card-wrapped list items. Card = dashboard widgets, galleries, settings groups only.
- Status → StatusDot/Token; Badge only for counts and enumerated states, never decoration.
- Custom styling: component props first; else style/className with tokens — var(--color-*|--spacing-*|--radius-*). No raw hex/px. (No StyleX/Tailwind compiler here — don't use xstyle/utility classes.)
- Tokens for every value (`astryx docs tokens`). Brand/accent via `astryx theme` — never override --color-* in :root.

MORE CLI:
  search "<query>"   find any component / hook / doc / template / block
  component --list   149 components by category
  template --list    page + block recipes
  docs <topic>       color, elevation, icons, illustrations, layout, migration, motion, principles, shape, spacing, styling, theme, tokens, typography
  swizzle <Name>     eject component source for deep customization
  upgrade --apply    run after any @astryxdesign/core bump
<!-- ASTRYX:END -->

## Project: Einer fehlt.

Client-only React 19 + TypeScript + Vite PWA game (German ABC letter-search, see `SPEC.md` for product spec, `CONTEXT.md` for domain glossary, `docs/ARCHITECTURE.md` for technical architecture). No backend, no router, no state library — everything lives in `src/App.tsx`.

**Domain terms — use these exact German words in code, comments, and copy, never synonyms:**
Alphabet, Anordnung (alphabetisch/gemischt), Raster, fehlender Buchstabe, Antwort, Runde, Partie, Fehlversuch, Suchzeit, Auflösung, Bestzeit. Full definitions and forbidden synonyms in `CONTEXT.md`.

**Conventions:**
- All user-facing strings live in `src/copy.ts` — never inline a German string literal in `App.tsx` or elsewhere. This is what lets a future translation happen without touching component structure.
- Game state lives in two `src/` modules that own their state machines: `runde-timer.ts` (Suchzeit-Accumulation, pause/resume, idempotent) and `partie.ts` (Runde → Celebrating → Finished transitions, phase machine). `App.tsx` orchestrates React rendering and the 800ms reward delay; both modules are pure TypeScript and unit-testable without a browser.
- Avoid `useRef` plus separate setState-per-tick for high-frequency values. The timer module owns its own clock; React only snapshots totals.
- `localStorage`-Zugriffe gehen ausschließlich über `src/persistence.ts` (`localGameStorage.bestTimes.read/write`, `localGameStorage.sensory.read/write`) — mit genau den zwei Keys `einer-fehlt:best-times` und `einer-fehlt:sensory-feedback`, dokumentiert in `docs/ARCHITECTURE.md` §Persistenz. Neue persistierte Werte legen dort einen weiteren Slot an, App.tsx ruft keinen `localStorage.getItem` mehr direkt.
- Pause is only ever triggered by `document.visibilitychange`, never by a manual "pause" affordance — this is a deliberate product decision (SPEC.md), not an oversight to "fix".

**Testing:**
- Tests are Playwright-only, driven through accessible roles/names/visible state against the real rendered app — never snapshot markup or reach into component internals, hooks, or reducers. Clock and randomness are controlled at the app boundary so time- and letter-arrangement-dependent tests stay deterministic.
- `tests/game.spec.ts` (gameplay), `tests/accessibility.spec.ts` (a11y), `tests/pwa.spec.ts` (production-build-only: manifest, service worker, offline).

**Anti-patterns for this project:**
- No `<div>` or raw CSS layout (see ASTRYX rules above) — this applies doubly here since the whole UI is one file.
- No new persisted game state (history, streaks, stats) — explicitly out of scope per `SPEC.md`.
- No artificial penalty time on a failed attempt (Fehlversuch) — search time only ever reflects real elapsed time.
- No resuming a game across a reload or full navigation away — a stale in-memory game state is intentionally discarded, not a bug.
- No dark mode / alternate color schemes, no additional UI languages — both explicitly out of scope for v1.
