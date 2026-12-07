# AGENTS.md — Engineering & Architecture Guide for DETENTION: THE MIDNIGHT ESCAPE

> **Authoritative Root Instructions:** This document is the single source of truth for all AI agents and engineers working in this repository. Where older files in `docs/` (`docs/agent.md`, `docs/architecture.md`, `docs/detailed-design.md`) specify a Vanilla JS/Vite/Edge-Functions stack, **this `AGENTS.md` supersedes them on technology stack, phased roadmap, and frontend folder structure**, while preserving all gameplay rules, puzzle fixtures, scoring formulas, and progression semantics defined in `docs/detailed-design.md`.

---

## 1. Project Overview

**DETENTION: THE MIDNIGHT ESCAPE** is a single, connected, story-driven haunted-school browser escape adventure designed for students (14+). Players do not play four disconnected minigames; instead, they register a nickname, enter a continuous midnight narrative, unlock and clear four sequential rooms in one unified session, escape through the main school gate, and view their results and ranking.

### Core Experience & Progression
- **Sequential 4-Level Campaign:**
  1. **Level 1 — The Classroom:** Wake up at midnight, inspect clues, solve 3 riddles, unlock the teacher's drawer, collect the Classroom Key, and unlock the door.
  2. **Level 2 — The Library:** Pass the ghost librarian's 3-round timed symbol memory challenge (`star`, `moon`, `diamond`, `clover`, `triangle`, `circle`; sequences of length 3, 4, 5) to earn the Library/Corridor Pass.
  3. **Level 3 — The Forbidden Corridor:** Navigate a 7×7 grid maze from `[0,0]` to `[6,6]` managing Energy (`24` max), Noise (`>= 6` wakes the monster), Traps, the Security Key (`[4,1]`), and the Monster (`[4,6]`).
  4. **Level 4 — The Science Laboratory:** Redirect a laser across a 5×5 grid from Emitter `[2,0]` through 3 toggleable mirrors (`M1`, `M2`, `M3`) around obstacles (`#`) to hit Target `[4,4]` within `8` rotations per attempt, deactivating the main gate lock.
- **Unified Session & Scoring:**
  - One active session, one shared HUD, one persistent inventory (`classroom_key`, `library_pass`, `security_key`), and sequential room unlocks (`1 → 2 → 3 → 4`).
  - Each level scores `0–100` (clamped integer penalties); total session score is `0–400`.
  - Completed rooms become **read-only** summaries (no duplicate points).
  - Restarting an active/failed room retains accumulated penalties (`wrongAnswers`, `mistakes`, `totalTraps`, `failedAttempts`); restarting the entire game creates a fresh session.
  - **Achievement Bands:** `400` Midnight Legend · `350–399` Master Escape Artist · `300–349` Ghost Hunter · `250–299` Fearless Survivor · `200–249` Brave Explorer · `0–199` Lucky Survivor.
- **Tone & Safety:** Atmospheric indie mystery (moonlight, deep midnight indigo, glowing violet, warm lantern gold). Student-friendly—no gore, graphic horror, or rapid seizure-inducing flashing.

---

## 2. Approved Stitch Design Authority

The `designs/stitch/` directory is the **authoritative source of truth for all UI, UX, visual design, copy, and screen layouts**.

### Mandatory Design Rules
1. **Read Before Building:** Consult [`designs/stitch/detention_the_midnight_escape_design_system.md`](designs/stitch/detention_the_midnight_escape_design_system.md) and the corresponding desktop and mobile `code.html` files in `designs/stitch/01_welcome_*` through `14_pause_and_settings_*` before implementing any screen or component.
2. **Never Modify `designs/stitch/`:** Treat every file inside `designs/stitch/` as strictly read-only. Never edit, overwrite, rename, or delete Stitch reference files.
3. **Rebuild in Native React — Never Use `<iframe>`:** Translate Stitch designs into clean, modular React + Tailwind CSS + Motion + Lucide React components. Never embed `code.html` via iframes, raw HTML injection, or `dangerouslySetInnerHTML`.
4. **Preserve Approved Design Tokens & Typography:**
   - **Surfaces:** `#090814` (surface), `#17152E` (surface-container-low), `#211831` (surface-container), `#2C2240` (surface-container-high), `#F8FAFC` (on-surface), `#A5A3B5` (on-surface-variant).
   - **Accents & Semantics:** `#A855F7` (primary violet), `#6366F1` (secondary indigo), `#FBBF24` (gold highlights), `#22C55E` (success), `#F59E0B` (warning), `#EF4444` (danger), `#474554` / `#302F3D` (outlines).
   - **Fonts:** `Cinzel Decorative` (display titles), `Space Grotesk` (headings, room names, buttons/labels), `Inter` (story & riddle body copy), `Space Mono` with `tabular-nums` (timers, scores, clue counters, coordinates).
   - **Responsive Targets:** Desktop `1440 × 900` stage with `1280px` centered HUD/content container; Mobile `390 × 844` single-column adaptation with `44px+` touch targets and zero horizontal overflow (`360px–1920px` support).
5. **Report Missing Assets — Never Silently Replace:**
   - Stitch HTML files may reference external placeholder URLs (e.g., Google-hosted artwork, CDN links, or Material Symbols).
   - Do **not** silently swap in unrelated stock images, broken external links, or unapproved visual changes.
   - Always audit and **explicitly report** any missing local assets needed in `frontend/public/images/` or `frontend/public/audio/` (and use clean, documented CSS/SVG placeholders only when explicitly part of the current milestone plan).
6. **Accessibility Non-Negotiables:** Honor `prefers-reduced-motion`, support full keyboard & touch navigation, manage focus on screen transitions, provide `aria-live` announcements for scores/errors/timers, pair color with text/icons, and persist audio mute settings.

---

## 3. Updated Technology Stack (Supersedes Conflicting Docs)

This section **supersedes** the Vanilla HTML/CSS/JS, Vite, and Supabase Edge Functions stack described in `docs/agent.md`, `docs/architecture.md`, and `docs/detailed-design.md`.

### Frontend (Active Workspace: `frontend/`)
| Layer | Approved Technology | Notes |
|---|---|---|
| Framework | **Next.js (App Router)** + **React** | Modular app shell inside `frontend/` |
| Language | **TypeScript** | Strict typing across UI, engine, stores, and data |
| Styling | **Tailwind CSS** | Configured with approved Stitch design tokens |
| Animation | **Motion** (`motion` / Framer Motion) | GPU-friendly transitions honoring `prefers-reduced-motion` |
| Icons | **Lucide React** | Replaces Stitch Material Symbols / CDN icon dependencies cleanly |
| State Management | **Zustand** | Central session, progression, inventory, level, and audio/settings store |
| Client Persistence | **LocalStorage** | Session recovery, local progress, settings/mute, and leaderboard cache during frontend phases |

### Future Backend (Phase 5+ Only)
| Layer | Approved Technology | Notes |
|---|---|---|
| Runtime & Framework | **Node.js** + **Express.js** | Dedicated backend service; replaces Supabase Edge Functions from legacy docs |
| API Style | **REST APIs (JSON)** | Server-authoritative game actions, validation, idempotency receipts, and leaderboard endpoints |

### Future Database & Auth (Phase 6+ Only)
| Layer | Approved Technology | Notes |
|---|---|---|
| Database | **Supabase PostgreSQL** | Relational persistence for players, sessions, level states, results, and receipts |
| Authentication | **Supabase Auth** | Player identity & JWT verification |

> **Conflict Resolution Order:**
> 1. Explicit user / coordinator instruction
> 2. This `AGENTS.md` (stack, Stitch authority, 7-phase roadmap, gating rules, folder conventions)
> 3. `designs/stitch/` (UI/UX, tokens, screens, copy)
> 4. `docs/detailed-design.md` (exact puzzle fixtures, state transitions, timers, scoring formulas)
> 5. `docs/PRD.pdf` & `docs/FRD.pdf` (product & functional requirements)
> 6. `docs/architecture.md` & `docs/agent.md` (conceptual security/data-model guidance where compatible)

---

## 4. Strictly Controlled 7-Phase Roadmap & Milestone Gating Rules

Development proceeds strictly through seven sequential phases. **Never skip phases or mix future-phase infrastructure into earlier milestones.**

### The 7 Phases
1. **Phase 1 — Frontend Foundation**
   - Initialize Next.js App Router + TypeScript + Tailwind CSS + ESLint inside `frontend/`.
   - Install approved frontend dependencies (`zustand`, `motion`, `lucide-react`) and create the modular folder structure.
   - Configure Stitch design tokens, fonts, global theme CSS, core types, data fixtures, base UI primitives, shared HUD/layout components, and Zustand + LocalStorage store skeleton.
2. **Phase 2 — Frontend Navigation & Screens**
   - Implement all non-gameplay and shell screens faithfully from `designs/stitch/` (Welcome, Player Registration, Story Introduction, Haunted School Level Map, How to Play, Pause & Settings, Level Completed, Failed Attempt, Final Escape, and Global Leaderboard UI shell).
   - Connect screen transitions, sequential room lock/unlock states, audio mute toggle, reduced-motion support, and LocalStorage session resume/abandon flows.
3. **Phase 3 — Individual Gameplay Mechanics**
   - Implement each of the 4 levels in isolation using pure TypeScript rules in `src/engine/` and room UIs in `src/features/*`, strictly matching `docs/detailed-design.md`:
     - **Level 1 (Classroom):** Blackboard/notebook/textbook/drawer/door inspection, 3 riddles with normalized alias validation, once-per-riddle `-5` hint penalty, `-5` wrong answer penalty, drawer → key → door sequence.
     - **Level 2 (Library):** 3 rounds (`3/4/5` symbols, `3s/4s/5s` reveal, `20s/20s/25s` input), repeat symbols allowed, undo/clear before submit, `-10` penalty per wrong sequence or timeout.
     - **Level 3 (Forbidden Corridor):** 7×7 fixed maze, `24` energy, `5` max safe noise (`>= 6` fails), traps (`-3` extra energy, `+3` noise, `-5` cumulative score penalty), monster adjacency (`+2` noise), monster collision fail, key pickup `[4,1]`, exit `[6,6]`, `-2` per move above `14`, `-10` per failed attempt.
     - **Level 4 (Science Laboratory):** 5×5 fixed laser board, SVG beam rendering, `M1`/`M2`/`M3` mirror toggling, cycle/boundary/obstacle detection, `8`-rotation limit per attempt, `-5` per rotation above `3`, `-10` per failed attempt.
4. **Phase 4 — Frontend Integration & Testing**
   - Connect all 4 rooms end-to-end through the shared shell, HUD, inventory, map, completion, failure/retry, final gate escape, results, and local session persistence.
   - Enforce read-only completed levels, refresh/resume behavior, responsive desktop (`1440×900`) & mobile (`390×844`) layouts, keyboard/touch controls, and automated unit + browser tests.
5. **Phase 5 — Node.js Backend**
   - Build the Express.js REST API server with server-authoritative game engine/reducers, input validation, idempotency receipts, revision checks, and rate limiting.
6. **Phase 6 — Supabase Database**
   - Provision Supabase PostgreSQL migrations, RLS policies, relational constraints, Supabase Auth integration, and leaderboard queries.
7. **Phase 7 — Full-Stack Integration & Deployment**
   - Connect the `frontend/` Next.js app to the Node.js/Express REST APIs and Supabase Auth/DB, replace frontend-only local persistence with authoritative backend sync, verify cross-browser/cross-device leaderboard behavior, and deploy.

### Milestone Gating Rules (Mandatory)
- **Strict Frontend Isolation (Phases 1–4):** Do **NOT** create backend servers, Express routes, Supabase clients, SQL migrations, or `.env` database secrets during Phases 1–4. Keep persistence abstracted behind `src/services/` and `src/stores/` so Phase 7 integration swaps cleanly.
- **No Unrequested Scope Creep:** Implement only what the active milestone specifies. Do not jump ahead to later levels, backend endpoints, or extra libraries without explicit approval.
- **Mandatory Verification Gate Before Completing Any Milestone:**
  Every milestone affecting code in `frontend/` MUST pass all four checks before being marked complete:
  1. **TypeScript:** `npx tsc --noEmit` exits `0` with zero type errors.
  2. **ESLint:** `npm run lint` exits `0` with zero lint errors.
  3. **Production Build:** `npm run build` completes cleanly.
  4. **Browser Verification:** Start the dev/preview server and verify the rendered app in a real browser across desktop and mobile viewports (checking layout fidelity against Stitch, interactive controls, and zero console/runtime errors).
- **Truthful Reporting:** Only report commands, tests, and browser checks that were actually executed after the final edit, along with exact outcomes and any remaining gaps or missing assets.

---

## 5. Frontend Modular Folder Structure Conventions

All frontend code lives inside `c:\Users\raj12\Desktop\game\frontend\` and follows strict separation of concerns:

```text
frontend/
  public/
    images/              # Approved/licensed background, character, object, and icon assets
    audio/               # Approved/licensed ambient music and sound effects
  src/
    app/                 # Next.js App Router pages, root layout, font loading, globals.css
    components/
      ui/                # Pure reusable design-system primitives (Button, Badge, Card, Input, Modal)
      layout/            # App shell, shared HUD, navigation headers, responsive stage wrappers
      game/              # Shared gameplay widgets (Timer, ScoreDisplay, InventoryBar, CluePanel, FeedbackToast)
      animations/        # Motion wrappers, reduced-motion guards, MidnightClock, GateReveal
    features/
      classroom/         # Level 1 UI & room-specific interactive scene components
      library/           # Level 2 UI & memory sequence symbol board
      corridor/          # Level 3 UI & 7x7 maze grid + D-pad/keyboard controls
      laboratory/        # Level 4 UI & 5x5 SVG laser beam + mirror toggle board
    engine/              # Pure TypeScript rules, reducers, scoring, BFS/maze & laser ray-tracer (NO React/DOM)
    stores/              # Zustand store(s) for session, progression, inventory, level state, audio/settings
    hooks/               # Reusable React hooks (countdown timer, keyboard controls, audio, hydration)
    services/            # LocalStorage persistence, audio playback, and future REST API client interfaces
    types/               # Shared TypeScript interfaces (Session, LevelState, Actions, Results, Leaderboard)
    data/                # Static fixtures (riddles, library symbols, 7x7 maze, 5x5 laser board, story text)
    utils/               # Pure helpers (answer normalization, score clamping, time formatting, validators)
```

### Dependency & Boundary Rules
- **`src/engine/` & `src/utils/`:** Must remain pure TypeScript with **zero** imports from `react`, `next`, `window`, or `document`, enabling direct unit testing and straightforward reuse/porting in Phase 5.
- **`src/features/*`:** Render room-specific UI and dispatch actions to the store/engine; must not directly mutate `localStorage` or cross-import internal files from other levels.
- **`src/components/*`:** Reusable presentation and shared game HUD components; keep domain-specific level logic in `src/features/*` and `src/engine/`.
- **`src/services/`:** Owns browser side-effects (`localStorage`, Web Audio / `<audio>`, and future `fetch` API calls). Components and features must go through stores/hooks rather than calling storage or network APIs directly.
- **`src/data/`:** Single source for static game fixtures matching `docs/detailed-design.md`; never duplicate maze matrices, riddle answers, or mirror coordinates across components.
