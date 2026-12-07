# GEMINI.md — Session Log & Project Continuation State

> **Purpose:** Persistent project context, architectural state, and session response log for **DETENTION: THE MIDNIGHT ESCAPE**, enabling seamless continuation across sessions.

---

## 1. Current Milestone & Resume Point

- **Active Milestone:** Milestone 2.8 — Complete Frontend Audit, Integration Testing and Stabilisation (Complete)
- **Status:** Audit, Zustand persistence `version: 1` + `migrate` + invariant guards, `MilestoneStatusModal` removal from Corridor/Lab failure overlays, Playwright E2E suite (`2/2` passed in headless Chrome), Vitest (`42/42` passed), TypeScript (`exit 0`), ESLint (`exit 0`, 0 warnings), and Next.js production build (`exit 0`, 16/16 routes) all complete.
- **Completed Milestones & Steps:**
  - **Milestone 2.8 Stabilisation & Verification:**
    - Hardened `src/stores/useGameStore.ts` persistence with `version: 1`, `migrate`, and `merge` invariant guards (unlocking `1` and `(completed + 1)`, clearing stale `finalResult` / `'completed'` when `< 4` levels complete) + regression test in `src/engine/__tests__/finalEscape.test.ts`.
    - Removed leftover `MilestoneStatusModal` / `howToOpen` dialogs from `CorridorScene.tsx` and `LabScene.tsx`, routing `"View Instructions"` cleanly to `/instructions`.
    - Added `@playwright/test` (`frontend/playwright.config.ts`, `frontend/e2e/escape-campaign.spec.ts`) verifying full 4-level campaign (`400/400` and `370/400`), persistence across reload, `Play Again`, multi-player leaderboard, route guards, and 5 responsive viewports (`1440×900`, `1366×768`, `768×1024`, `390×844`, `360×800`) with zero console/page errors and zero horizontal overflow.
    - Created `docs/frontend-audit.md`, `docs/gameplay-enhancement-plan.md`, and `docs/testing-report.md`.
  - **Milestone 2.1 Build Resolution:** Added `experimental.turbopackPluginRuntimeStrategy: "workerThreads"` in `frontend/next.config.ts` (Next.js `v16.5.0`), resolving the Windows Turbopack EACCES worker IPC error (`npm run build` passed).
  - **Milestone 2.2–2.5:** Implemented `/register`, `/introduction`, `/map`, Level 1 (`/game/classroom`), Level 2 (`/game/library`), and Level 3 (`/game/corridor`).
  - **Milestone 2.6 Level 4 — The Science Laboratory:**
    - Implemented `src/types/laboratory.ts`, `src/data/laboratoryPuzzle.ts` (5×5 laser puzzle matching `docs/detailed-design.md` §7), and `src/engine/laboratory.ts` (all 8 reflection rules, cycle/boundary/obstacle/target simulation, exhaustive 8-config solver verifying `minimumRotations = 3`, 8-rotation cap, score `clamp(100 - max(0, rotationsUsed - 3)*5 - failedAttempts*10, 0, 100)`).
    - Extended `useGameStore.ts` (`laboratory` slice, `mainGateUnlocked`), `audio.ts` (`rotate`, `obstacle`), `RouteGuard.tsx`, `LevelCompletion.tsx`, `src/features/laboratory/*` (SVG laser overlay & interactive mirrors), `/game/laboratory`, and 6 unit/store test blocks (`src/engine/__tests__/laboratory.test.ts`).
  - **Milestone 2.7 Final Escape, Results & Local Leaderboard:**
    - **Pure Achievements & Ranking:** `src/utils/achievement.ts` (`getAchievementForScore` across all 6 bands `0–400`), `src/types/leaderboard.ts`, `src/engine/leaderboard.ts` (`validateLeaderboardEntry`, deterministic `compareLeaderboardEntries`, `selectBestPerPlayer`, `buildLeaderboardSnapshot`), and `src/services/leaderboard.ts` (`LeaderboardRepository` interface + `LocalLeaderboardRepository` adapter ready for future Phase 5–7 REST API swap).
    - **Store Finalization & Play Again:** Extended `useGameStore.ts` with `playerId`, `sessionStartedAt`, `completedAt`, `finalResult`, atomic idempotent `finalizeEscapeAction()`, and `playAgainSameProfile()` (resets 4 levels & inventory while preserving `playerId`, profile, `soundPreferences`, and historical leaderboard records).
    - **Routes & UI:** Built 5-scene `/escape` (`src/app/escape/page.tsx`) with animated school gate, midnight-to-dawn transition, Skip Animation, and reduced-motion support; `/results` (`src/app/results/page.tsx`) with animated score counter, room breakdown, achievement, and rank; `/leaderboard` (`src/app/leaderboard/page.tsx`) with Top-3 podium, full rankings, empty state, and local disclaimer; `/instructions` (`src/app/instructions/page.tsx`). Updated `WelcomeScreen.tsx`, `GameHud.tsx`, `gameMetadata.ts`, and `/map` (`src/app/map/page.tsx`).
- **Verification Results After Final Edit (`frontend/`):**
  - `npm test` (`vitest run`): passed (`42/42` tests across `classroom.test.ts`, `library.test.ts`, `corridor.test.ts`, `laboratory.test.ts`, and `finalEscape.test.ts`)
  - `npx playwright test`: passed (`2/2` E2E & 5-viewport responsive specs in headless Chrome)
  - `npx tsc --noEmit`: passed (`exit 0`)
  - `npm run lint`: passed (`exit 0`, 0 errors, 0 warnings)
  - `npm run build` (Turbopack with `workerThreads`): passed (`exit 0`, 16/16 routes generated)
- **Next Step:**
  - Wait for user review before gameplay enhancements or **Phase 5 — Node.js Backend**.

---

## 2. Recorded Session Responses & Swarm Log

### Step 1 — Root Documentation (`docs-writer`, Board `#5`)
- Created `c:\Users\raj12\Desktop\game\AGENTS.md` establishing:
  - Sequential 4-level campaign overview, scoring (`0–100` per room, `0–400` total), and achievement bands.
  - Approved Stitch design authority (`designs/stitch/` is strictly read-only; rebuild in native React without iframes; report missing assets rather than silently replacing).
  - Updated technology stack superseding older docs:
    - **Frontend (`frontend/`):** React, Next.js App Router, TypeScript, Tailwind CSS, Motion (`motion`), Lucide React, Zustand, LocalStorage.
    - **Future Backend (Phase 5+):** Node.js, Express.js, REST APIs.
    - **Future Database (Phase 6+):** Supabase PostgreSQL, Supabase Authentication.
  - 7-phase roadmap and strict Milestone Gating Rules (no backend/Supabase in Phases 1–4).

### Step 2 — Stitch Design & Docs Audit (`design-auditor`, Board `#7`)
- Audited all 29 files in `designs/stitch/` (`detention_the_midnight_escape_design_system.md` + 28 `code.html` files across `01_welcome_*` to `14_pause_and_settings_*`) and all 5 files in `docs/` (`agent.md`, `architecture.md`, `detailed-design.md`, `PRD.pdf`, `FRD.pdf`) without modifying any file.
- **Design Tokens Cataloged:**
  - 28+ color tokens (`#090814` surface, `#17152E` surface-container-low, `#211831` surface-container, `#2C2240` surface-container-high, `#F8FAFC` on-surface, `#A5A3B5` on-surface-variant, `#A855F7` primary, `#6366F1` secondary, `#FBBF24` gold, `#22C55E` success, `#F59E0B` warning, `#EF4444` danger, `#474554` outline, `#302F3D` outline-variant, plus container/on-* tokens).
  - Fonts: `Cinzel Decorative` (`700`), `Space Grotesk` (`500,600,700`), `Inter` (`400,500,600`), `Space Mono` (`400,700` with `tabular-nums`).
  - Typography scale (`display-lg` 56/64 through `mono-sm` 13/18), gutter spacing (`gutter-xs` 4px..`gutter-xl` 32px, `section` 48px, `page-margin` 24px), glows, `fogDrift` (14s), `floatSpark` (3.5s), and `prefers-reduced-motion` rules.
  - Note: `designs/stitch/components/*.html` referenced at the end of `detention_the_midnight_escape_design_system.md` do not exist on disk.
- **Missing Local Assets Identified (never hotlinked):**
  - `frontend/public/images/`: 10 background illustrations (`school-exterior-midnight` for `01_welcome` & `12_desktop`, `classroom-moonlight`, `story-dismissal-4pm`, `school-floorplan`, `level1-classroom`, `level2-library`, `level3-corridor`, `level4-sciencelab`, `final-escape-gates`, `how-to-play-map`) + 4 student avatar portraits (`Maya Lin`, `Leo Vance`, `Zane Brooks`, `Aria Chen`).
  - `frontend/public/audio/`: Ambient midnight soundtrack + SFX clips (UI click, clue/key pickup, correct/wrong chime, trap/monster alert, laser hum/hit, gate unlock).
- **Icons:** 53+ Material Symbols names mapped to `lucide-react`.

### Step 3 — Next.js Project Initialization (`frontend-init`, Board `#8`)
- Initialized Next.js App Router project in `frontend/`:
  - **Dependencies (`frontend/package.json`):** `next@16.5.0`, `react@19.3.1`, `react-dom@19.3.1`, `zustand@5.1.0`, `motion@15.0.1`, `lucide-react@1.88.0`.
  - **DevDependencies:** `tailwindcss@4.3.3`, `@tailwindcss/turbopack@4.3.3`, `typescript@5.9.3`, `eslint@10.16.0`, `eslint-config-next@16.5.0`, `@types/node@^20`, `@types/react@^19`, `@types/react-dom@^19`.
- Created full modular folder structure (`src/app/`, `src/components/{ui,layout,game,animations}/`, `src/features/{classroom,library,corridor,laboratory}/`, `src/engine/`, `src/stores/`, `src/hooks/`, `src/services/`, `src/types/`, `src/data/`, `src/utils/`, `public/{images,audio}/`).

### Step 4 — Game State, Pure Data & Persistence (`game-state`, Board `#11`)
- Created:
  - `frontend/src/types/game.ts`, `frontend/src/types/index.ts`
  - `frontend/src/data/gameMetadata.ts`, `frontend/src/data/index.ts` (4 levels metadata, achievement bands, `MILESTONE_DESTINATIONS` status registry)
  - `frontend/src/utils/score.ts`, `frontend/src/utils/index.ts` (pure TS: `clampScore`, `computeTotalScore`, `formatScoreDisplay`)
  - `frontend/src/services/storage.ts`, `frontend/src/services/audio.ts`, `frontend/src/services/index.ts` (safe LocalStorage wrapper + `MISSING_AUDIO_ASSETS` list)
  - `frontend/src/stores/useGameStore.ts`, `frontend/src/stores/index.ts` (Zustand v5 `persist` store with `playerName`, `currentLevel`, `unlockedLevels`, `completedLevels`, `levelScores`, `totalScore`, `gameStatus`, `inventory`, `soundPreferences`, and actions `setPlayerName`, `toggleMusic`, `toggleSfx`, `toggleReducedMotion`, `startNewSession`, `resetProgress`)
  - `frontend/src/hooks/useHydrated.ts`, `frontend/src/hooks/index.ts`
- Verification run by worker: `npx tsc --noEmit` (exit `0`), `npm run lint` (exit `0`).

### Step 5 — Stitch Design System (`design-system`, Board `#12`)
- Created/updated:
  - `frontend/src/app/layout.tsx` (loaded Google Fonts via `next/font/google`, wrapped app in `MotionProvider`, dark surface theme)
  - `frontend/src/app/globals.css` (Tailwind v4 `@theme inline` + `:root` CSS vars for all 28 Stitch color tokens, 16 typography scales, spacing/radius tokens, glass/glow utilities, `fogDrift`/`clockColonPulse`/`goldAmbientGlow` keyframes with `prefers-reduced-motion: reduce`, focus rings)
  - `frontend/src/components/ui/`: `Button.tsx`, `Badge.tsx`, `Card.tsx`, `Modal.tsx`, `ProgressIndicator.tsx`, `Toast.tsx`, `index.ts`
  - `frontend/src/components/layout/`: `StageContainer.tsx`, `HudHeader.tsx`, `index.ts`
  - `frontend/src/components/animations/`: `MotionProvider.tsx`, `FadeIn.tsx`, `AtmosphereFog.tsx`, `MidnightClock.tsx`, `index.ts`
- Verification run by worker: `npx tsc --noEmit` (exit `0`), `npm run lint` (exit `0`).

### Step 6 — Welcome Screen (`welcome-screen`, Board `#15`)
- Created/updated:
  - `frontend/src/components/game/SchoolMidnightBackdrop.tsx` (local SVG/CSS Oakridge High silhouette + moonlight backdrop placeholder `SCHOOL_MIDNIGHT_BACKDROP_DATA_URI` without external hotlinks; exports `MISSING_WELCOME_IMAGE_ASSET`)
  - `frontend/src/components/game/MilestoneStatusModal.tsx` (Stitch `#how-to-modal` dialog + Milestone 2.2 status notices for `Start Game` / `Continue Game`, with hydrated saved-session awareness)
  - `frontend/src/components/game/WelcomeScreen.tsx` (desktop + mobile Stitch layout parity, `MidnightClock`, LocalStorage-persisted music toggle, `Start Game`, `Continue Game`, `Leaderboard` gold toast, `How to Play` modal, desktop footer)
  - `frontend/src/components/game/index.ts` and `frontend/src/app/page.tsx`
- Verification run by worker:
  - `npx tsc --noEmit`: exit `0`
  - `npm run lint`: exit `0`
  - `npm run build` (Turbopack): exit `1` (`connect EACCES 127.0.0.1:3667` in `@tailwindcss/turbopack`)
  - `npx next build --webpack`: exit `0` (`Compiled successfully in 12.3s`, static routes `/` and `/_not-found`)

---

## 3. Strict Guardrails Reminder (For Future Sessions)
- Never modify anything in `designs/stitch/`.
- Keep `src/engine/` and `src/utils/` pure TypeScript (no `react`, `next`, `window`, or `document` imports).
- Do not implement Node.js/Express backend or Supabase database tables during Phases 1–4.
- Complete Milestone 2.1 verification (`tsc`, `eslint`, default `npm run build`, and desktop/mobile browser inspection) before starting Milestone 2.2.
