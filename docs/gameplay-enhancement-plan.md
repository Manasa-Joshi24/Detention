# Gameplay Enhancement Plan — DETENTION: THE MIDNIGHT ESCAPE

> **Purpose:** Technical readiness plan for post-stabilisation gameplay enhancements across Levels 1–4, preserving the pure TypeScript `src/engine/` architecture, Stitch UI tokens, and `0–100` per-room (`0–400` total) campaign scoring contract.

---

## 1. Current Level Baseline & Architecture Assessment

| Level | Engine Module | Current Mechanic | Current Constraints & Limitations |
|---|---|---|---|
| **1. Classroom** | `src/engine/classroom.ts` | 6 interactive hotspots, 3 fixed riddles (`clock`, `piano`, `towel`), `-5` wrong / `-5` hint | Single static riddle pool; linear drawer → key → door unlock with no bonus clue items |
| **2. Library** | `src/engine/library.ts` | 3 timed memory rounds (`3/4/5` symbols; `3s/4s/5s` reveal; `20s/20s/25s` input), `-10` wrong/timeout | Random symbols from 6-symbol set without seeded difficulty modes or streak/speed feedback |
| **3. Corridor** | `src/engine/corridor.ts` | 7×7 fixed maze, `24` energy, `5` max safe noise, trap `[2,5]`, monster `[4,6]`, key `[4,1]`, shifting wall `[0,4]` every 4 moves | Single static layout; monster is stationary (`[4,6]`) rather than patrolling on a predictable beat |
| **4. Science Lab** | `src/engine/laboratory.ts` | 5×5 fixed grid, `M1`/`M2`/`M3` mirrors, `8`-rotation limit per attempt, `-5` above 3, `-10` fail | Single static board; only 1 emitter color and binary `/` vs `\` mirror states |

---

## 2. Recommended Enhancements (Preserving Core Fairness & `0–400` Cap)

### Level 1 — The Classroom (`src/engine/classroom.ts`, `src/data/classroomRiddles.ts`)
- **Enhancement:** Support curated rotating riddle variants per hotspot (e.g., 2–3 balanced student-friendly riddles per object selected at session start and persisted in `ClassroomState`) so repeat playthroughs stay fresh while keeping identical `acceptedAnswers` normalization and `-5` penalty rules.
- **Engine Impact:** Store `selectedRiddleIds` inside `ClassroomState` (pure serializable data) and add a `migrate` bump if schema changes.

### Level 2 — The Library (`src/engine/library.ts`, `src/features/library/`)
- **Enhancement:** Add optional audio-visual cadence cues during `REVEAL` (distinct soft chime per symbol) and a clear countdown warning pulse in the final `5s` of `INPUT` (honoring `prefers-reduced-motion`).
- **Scoring Impact:** None; preserves `100 - (wrongAttempts + timeouts) * 10`.

### Level 3 — The Forbidden Corridor (`src/engine/corridor.ts`, `src/features/corridor/`)
- **Enhancement:** Add creaking-floorboard visual/audio telegraphing before `[0,4]` shifts (showing turns remaining until next toggle, e.g. `Shifts in 1 move`) and highlight monster adjacency danger ring before stepping onto adjacent tiles.
- **Reuse Opportunity:** Extract shared grid/coordinate types and D-pad/keyboard input hook (`useGridNavigation`) between Level 3 and future grid puzzles.

### Level 4 — The Science Laboratory (`src/engine/laboratory.ts`, `src/features/laboratory/`)
- **Enhancement:** Add mirror angle indicator badges (`/` 45° vs `\` 135°), animated beam impact sparks on obstacles/target (respecting `prefers-reduced-motion`), and optional multi-board preset support in `LAB_PUZZLE_CONFIG` for replay/practice modes without altering campaign scoring.

---

## 3. Shared Cross-Cutting Improvements Before Phase 5 (Backend)

1. **Pure Engine Action Serialization:** Keep all level reducers (`classroom`, `library`, `corridor`, `laboratory`) accepting plain JSON payloads and returning deterministic state transitions so Phase 5 Express.js REST handlers can execute the exact same engine logic server-side.
2. **Real Raster & Audio Assets:** Populate `frontend/public/images/` and `frontend/public/audio/` with approved/licensed assets to upgrade from SVG/WebAudio placeholders without changing component layouts.
3. **Accessibility Polish:** Maintain `44px+` touch targets, `aria-live` score/error announcements, and keyboard shortcuts across all new interactions.
