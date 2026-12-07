# Frontend Audit Report — DETENTION: THE MIDNIGHT ESCAPE

> **Milestone:** 2.8 — Complete Frontend Audit, Integration Testing and Stabilisation  
> **Scope:** `frontend/` (Next.js App Router, React 19, TypeScript, Tailwind CSS v4, Zustand v5, Motion, Lucide React, LocalStorage)

---

## 1. Repository & Git Status Audit

- **Git Checkpoint Status:** Running `git status --short` inside `c:\Users\raj12\Desktop\game` resolves to the parent directory `C:\Users\raj12` (`fatal: your current branch 'master' does not have any commits yet`) because `c:\Users\raj12\Desktop\game` does not contain its own `.git` repository. No parent Git state was modified.
- **Stitch Reference Authority (`designs/stitch/`):** Strictly untouched and read-only. All UI screens are native React + Tailwind + Lucide + Motion implementations.

---

## 2. Architecture, Routes & Engine Boundary Audit

### Verified App Router Routes (`frontend/src/app/`)
| Route | Purpose | Guard / Behavior |
|---|---|---|
| `/` | Welcome Screen (`WelcomeScreen.tsx`) | Hydrated resume / start / leaderboard / instructions navigation |
| `/register` | Player Registration (`PlayerRegistrationForm.tsx`) | Nickname validation (`2–30` chars), avatar choice, active-session replace guard |
| `/introduction` | Story Introduction | Requires registered player; skip/continue to `/map` |
| `/map` | Haunted School Map (`SchoolMapCanvas.tsx`) | Sequential room unlock status (`1 → 2 → 3 → 4`), score & inventory HUD |
| `/game/classroom` | Level 1 — The Classroom | Interactive hotspots, 3 riddles, drawer/key/door sequence, read-only replay |
| `/game/library` | Level 2 — The Library | 3-round timed memory sequence (`3/4/5` symbols), read-only replay |
| `/game/corridor` | Level 3 — The Forbidden Corridor | 7×7 grid stealth maze, energy/noise/traps/monster/key/exit, read-only replay |
| `/game/laboratory` | Level 4 — The Science Laboratory | 5×5 SVG laser ray-tracer, `M1`/`M2`/`M3` mirrors, 8-rotation cap, read-only replay |
| `/game/[room]` | Fallback dynamic room route | Redirects invalid/unimplemented rooms safely |
| `/escape` | Final Escape Sequence | 5-scene animated gate reveal + Skip Animation; requires all 4 levels complete |
| `/results` | Final Results & Achievement | Score breakdown (`0–400`), 6 achievement bands, rank, Play Again |
| `/leaderboard` | Local Leaderboard | Top-3 podium + best-per-player rankings + local persistence notice |
| `/instructions` | How to Play & Rules | All 4 room rules, controls, and scoring summary |

### Pure Engine Boundary (`src/engine/`, `src/utils/`)
- Zero imports from `react`, `next`, `window`, or `document` across `src/engine/` and `src/utils/`.
- All scoring formulas (`clampScore`, `computeTotalScore`, room-specific calculators) are pure deterministic functions covered by unit tests.

---

## 3. Issues Identified & Resolved in Milestone 2.8

1. **Zustand Persistence Versioning & Invariant Recovery (`frontend/src/stores/useGameStore.ts`)**
   - **Finding:** `persist(...)` lacked `version` and `migrate`, and `merge(...)` did not repair inconsistent `unlockedLevels` or stale `finalResult` / `gameStatus: 'completed'` states if `completedLevels` had fewer than 4 rooms.
   - **Resolution:** Added `version: 1`, `migrate: (persistedState) => persistedState` (preserving existing v0 sessions), and strict invariant guards in `merge`:
     - Always derives `unlockedLevels` to include `1` plus `(completed + 1)` for every completed room `1..3`.
     - Clears `finalResult` to `null` and downgrades `gameStatus` from `'completed'` to `'in_progress'` if `completedLevels.length < 4`.
   - **Regression Test:** Added unit test in `src/engine/__tests__/finalEscape.test.ts`.

2. **Leftover `MilestoneStatusModal` Usage in Gameplay Failure Overlays**
   - **Finding:** `CorridorScene.tsx` and `LabScene.tsx` still imported and rendered `MilestoneStatusModal` (`howToOpen` state) for `"View Instructions"` on failure overlays instead of routing to `/instructions`.
   - **Resolution:** Replaced `setHowToOpen(true)` with `router.push("/instructions")` in both `CorridorScene.tsx` and `LabScene.tsx`, removed unused `howToOpen` state, `MilestoneStatusModal` imports, and unused `playerName` selectors.

3. **Unused Export Cleanup Notice**
   - `MilestoneStatusModal.tsx` and `MILESTONE_DESTINATIONS` in `src/data/gameMetadata.ts` are no longer referenced by any active route or gameplay scene (retained non-destructively for reference).

---

## 4. Security, Accessibility & Performance Notes

- **XSS & Input Safety:** No `dangerouslySetInnerHTML` or raw HTML injection exists; player nicknames are normalized and stripped/rejected for `<`, `>`, and control characters via `validateNickname`.
- **Audio & Timer Safety:** `audioService` uses a single lazy `AudioContext` with user-muted preferences persisted in LocalStorage; level timers (`LibraryScene`, `CorridorScene`, `LabScene`) clean up intervals/listeners in `useEffect` teardown.
- **Asset Note:** Local placeholder SVG/data-URI backdrops and synthesized Web Audio SFX are active; raster/audio files in `frontend/public/images/` and `frontend/public/audio/` remain optional future enhancements.
- **Next.js Config (`frontend/next.config.ts`):** Uses `cacheComponents: true`, `partialPrefetching: true`, and `experimental.turbopackPluginRuntimeStrategy: "workerThreads"` for clean Windows Turbopack builds.
