# Testing Report — DETENTION: THE MIDNIGHT ESCAPE

> **Milestone:** 2.8 — Complete Frontend Audit, Integration Testing and Stabilisation  
> **Workspace:** `c:\Users\raj12\Desktop\game\frontend`

---

## 1. Automated Unit & Integration Tests (`Vitest`)

Command: `npm test` (`vitest run`)  
Result: **5 test files passed, 42 tests passed (0 failed, 0 skipped)**

| Test Suite | Tests | Scope Verified |
|---|---|---|
| `src/engine/__tests__/classroom.test.ts` | 11 | Riddle answer normalization, hint & wrong-answer penalties, drawer → key → door unlock order, score clamping |
| `src/engine/__tests__/library.test.ts` | 10 | 3-round memory sequences (`3/4/5`), repeat symbols, undo/clear, wrong/timeout `-10` penalties, door unlock |
| `src/engine/__tests__/corridor.test.ts` | 9 | 7×7 maze movement, walls, shifting wall `[0,4]`, traps, monster adjacency/collision, key `[4,1]`, exit `[6,6]`, 14-move optimal score |
| `src/engine/__tests__/laboratory.test.ts` | 6 | All 8 mirror reflection rules, obstacle/boundary/target ray-tracing, 8-rotation cap, `minimumRotations = 3`, score formula |
| `src/engine/__tests__/finalEscape.test.ts` | 6 | Achievement bands, deterministic leaderboard sorting/best-per-player, idempotent finalization, Play Again profile preservation, Zustand `version: 1` & `merge` invariant recovery |

---

## 2. Automated End-to-End & Responsive Browser Tests (`Playwright` / Headless Chrome)

Command: `npx playwright test` (`frontend/playwright.config.ts`, `frontend/e2e/escape-campaign.spec.ts` against `http://localhost:3000`)  
Result: **2 test specs passed (`1.6m`), 0 console errors, 0 uncaught page errors**

1. **Full Campaign, Persistence, Scoring & Leaderboard (`1.4m`):**
   - **Perfect Gameplay (`E2E_Legend`):** Registered on `/register` → skipped `/introduction` → solved Classroom (`clock`, `piano`, `towel`, drawer, key, door) → reloaded `/map` verifying `100 / 400` persistence → solved Library (all 3 dynamic reveal/input rounds) → solved Corridor (14 optimal moves) → solved Science Lab (`M1`, `M2`, `M3` single flips) → `/escape` → `/results` verified `400 / 400` and `Midnight Legend` → `/leaderboard` verified `E2E_Legend` → `Play Again` verified reset to `000 / 400` on `/map`.
   - **Profile Switch & Imperfect Gameplay (`E2E_Runner`):** Handled `Replace Unfinished Adventure?` guard on `/register` → intentionally triggered Classroom wrong answer + hint (`90/100`), Library Round 1 failure + retry (`90/100`), Corridor (`100/100`), Lab extra rotations (`90/100`) → `/escape` → `/results` verified `370 / 400` and `Master Escape Artist` → `/leaderboard` verified both `E2E_Legend` and `E2E_Runner` persisted.
2. **Route Guards & 5 Responsive Viewports (`12.8s`):**
   - Verified unauthenticated/incomplete access to `/results`, `/escape`, and `/game/laboratory` redirects safely.
   - Verified `document.documentElement.scrollWidth <= window.innerWidth` (zero horizontal overflow) across `/`, `/register`, `/instructions`, and `/leaderboard` at:
     - `1440×900` (Desktop)
     - `1366×768` (Laptop)
     - `768×1024` (Tablet)
     - `390×844` (Mobile)
     - `360×800` (Small Mobile)

---

## 3. Static Analysis & Production Build Gate

| Check | Command | Result |
|---|---|---|
| **TypeScript** | `npx tsc --noEmit` | Passed (`exit 0`, 0 errors) |
| **ESLint** | `npm run lint` | Passed (`exit 0`, 0 errors, 0 warnings) |
| **Production Build** | `npm run build` | Passed (`exit 0`, Next.js `16.5.0` Turbopack, 16/16 routes generated cleanly) |
