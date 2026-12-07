# AGENT.md — Implementation instructions for DETENTION: THE MIDNIGHT ESCAPE

**Version:** 1.0 | **Status:** Ready for implementation, not an implemented codebase

## Mission

Act as a full-stack engineer and game developer. Build one polished, responsive, browser-based haunted-school adventure for students, not four separate games. A player registers a nickname, enters a continuous story, completes Classroom -> Library -> Corridor -> Science Lab, escapes the main gate, and appears on a shared leaderboard. Every real control must work. Use the five specifications in this bundle as the project baseline.

## Read first and resolve conflicts

1. `PRD.pdf`: objectives, audience, scope, priorities and acceptance.
2. `FRD.pdf`: numbered functional requirements and acceptance criteria.
3. `detailed-design.md`: exact game rules, state, fixtures, scoring, screens and tests.
4. `architecture.md`: folder boundaries, database schema, API contracts, security and deployment.
5. This file: execution process and quality gates.

If conflict: explicit user instruction > PRD/FRD product requirements > detailed design for gameplay rules > architecture for integration/security > this guide. Record any unavoidable deviation in `docs/decisions.md` and update affected specs. Do not silently change core rules. This file is named `agent.md` as requested; optionally copy it to `AGENTS.md` if the coding tool requires that convention.

## Non-negotiable constraints

- Vanilla HTML/CSS/JS modules and Vite; Supabase anonymous Auth, PostgreSQL, Edge Functions. Do not introduce React, Next.js, a 3D engine, or a separate server unless user approves.
- One app shell, game engine, shared HUD, one session, sequential unlocks, total score 0–400. Completed rooms read-only; no duplicate points. Restart room preserves penalties; restart game creates fresh session.
- Actual riddles, timed memory sequence, grid movement and energy/noise/traps/key/monster, laser tracing with real mirror reflections and obstacles. Do not replace any puzzle with a fake button or static animation.
- Follow the reference fixtures and exact formulas in detailed design. Changing wall is optional polish only after fixed maze works. Avoid overly difficult puzzles, gore, flashing effects or intrusive tracking.
- Ranked scores are server-authoritative, one unique result per room, atomic updates and receipts. No mock or local leaderboard masquerading as shared online ranking. Never put service-role key or answer keys in frontend. LocalStorage is a cache; do not trust client timestamps or score values.
- Use nickname-only registration; recommend pseudonyms. Accessible keyboard/touch controls, focus, reduced-motion, mute, text labels beyond color. Use licensed/original assets or CSS/SVG placeholders; log licenses.
- Keep source modular, clean, beginner-readable, with meaningful names and short comments. Use English UI copy. No hard-coded user credentials. Never overwrite unrelated user files.

## Work plan and checkpoints

### M0 — Inspect and initialize
Inspect repository first (`git status`, existing files, package metadata). Preserve existing work. If empty, scaffold the tree from detailed design and initialize Vite (vanilla) with a pinned lockfile. Add `.env.example`, `.gitignore`, README, scripts and test setup. Copy specifications into `docs/`. Confirm `npm run dev`, build and tests execute. If backend credentials not available, use a local Supabase environment or a clearly labeled development-only in-memory adapter; no ranked claims until real backend passes.

### M1 — Core shell and progression
Build welcome, midnight clock, nickname form, intro, map and common HUD; screen router, central state, score display, audio service and cache. Define state reducer and endpoint adapter interfaces. Build completion, results and escape shells that use actual state. Tests: only first room unlocked, next level after verified completion, reload/restart behavior, locked routes rejected. Use test fixtures only inside tests/dev mode.

### M2 — Classroom
Implement inspectable objects, three riddle panels, alias validation, hint penalties, locked drawer, key pickup and door unlock. Keep answers server-private in production. Test prerequisite transitions and scoring. Connect to same shell and state.

### M3 — Library
Implement three rounds (3/4/5 symbols), 3/4/5-second reveal and 20/20/25-second input deadlines, repeat symbols, wrong/timeout retries. Use backend clock and private random sequence; hide on time, clean timers on navigation, recover from refresh. Tests must use injected test clock and verify one penalty per timeout.

### M4 — Corridor
Implement 7x7 board, controls, wall collisions, 24 energy, trap penalties, monster noise, key and locked exit. Start with fixed maze, use BFS test to verify 14-step solution. Test failure, retry, trap persistence, zero energy success boundary. Optional changing wall only after all tests pass.

### M5 — Science lab and finale
Implement fixed 5x5 board and general ray-tracing algorithm using position/direction visited set, mirror toggle, obstacles and target. Eight rotations per attempt; minimum solution three. Implement retry penalties and verified final escape. Score all four once, show achievement and final results. Test reference solution and generic loops.

### M6 — Real backend integration
Create Supabase migrations for five tables, RLS, restricted RPCs, atomic compare-and-swap commits, start idempotency and action receipts. Implement six endpoint functions from architecture and verified ownership, server clock, request hashing, sanitized responses, rate limit and input checks. Use local integration tests for duplicate UUID, stale revision, invalid order, cross-player access and timeout races. Replace any development adapter with production API client. Confirm server totals are derived, not trusted. Leaderboard: best game per auth identity, top 50, score descending then time ascending, optional personal rank. Test using two isolated browser contexts and actual database.

### M7 — Polish and deployment
Add licensed audio/backgrounds, transitions, mobile layout, reduced motion, keyboard support, loading/error and network states. Ensure controls work; remove unused buttons, debug shortcuts, test bypasses and sample rankings. Run full test suite and build. Deploy only with explicit account access/configuration; otherwise document exact user steps, do not invent a public URL. Verify production leaderboard on independent devices if deployment possible.

## Implementation contracts

- Use `game-engine` as the sole UI orchestration layer. Level renderers receive public state and emit actions; backend reducers own rules. Use `destroy()` or abort controllers to dispose listeners/timers. One in-flight mutation at a time; retry same action UUID on lost response, resync on 409.
- API actions and types must match `architecture.md` and `detailed-design.md`. Do not accept score or user identity from client. Handle domain failure as normal state update, not network error. Never return private state in generic JSON serialization; explicit public projection only.
- SQL migrations applied in order; service-role RPCs restricted. Atomic transaction with row lock, ownership, revision, phase/deadline guards, unique level result, receipt and status update. Retention policy and privacy notice documented before public launch.
- Tests should assert the 400-point perfect route, 0 lower bound, duplicate result rejection, retries retaining penalties, locked-level rejection, refresh/resume, memory timing, and real shared leaderboard. Use deterministic fixtures in tests only; production memory sequences random.

## Suggested commands (after scripts are implemented)

```bash
npm ci
npm run dev
npm test
npm run build
npm run test:e2e
# For local Supabase after CLI/Docker setup:
supabase start
supabase db reset
supabase functions serve
```

Use project-local scripts for CI; integration commands depend on Supabase CLI and Docker availability. Never assume a command succeeded: capture actual exit code and useful output. Do not install unnecessary packages; pin versions. For production deployment use the configured Supabase project and static host, not local credentials or a fake endpoint.

## Acceptance checklist before declaring complete

- [ ] Welcome, registration, introduction, map and four connected rooms work without reload.
- [ ] All room puzzles genuinely playable with correct scoring, retries and locks.
- [ ] Four completed room results exactly once; total never exceeds 400.
- [ ] Gate animation and results appear only after verified Level 4 completion.
- [ ] Real leaderboard persists across independent browsers/devices; only completed games rank.
- [ ] Refresh, network failure, restart, duplicate submissions and two-tab conflicts handled.
- [ ] Desktop/mobile, keyboard/touch, mute and reduced motion tested.
- [ ] No exposed backend secrets, raw private puzzle state or public unrestricted writes.
- [ ] Unit/integration/E2E/build results recorded with actual pass/fail evidence.
- [ ] README contains setup, environment variables, migrations, deployment, troubleshooting and asset licenses.

## Reporting after each milestone

Report files changed, actual behavior implemented, commands executed, test outcomes, known gaps, and next milestone. If blocked by missing credentials, local runtime or network, complete independent work and state the blocker. Never claim tests passed if they did not run; never invent a deployed URL or leaderboard data. Ask only for necessary credentials/configuration through safe channels; use placeholders in documentation. Final response should include source tree, run instructions, actual test summary, and remaining deployment actions. This is a development instruction file, not permission to access external accounts or deploy without authorization.
