# DETENTION — The Midnight Escape

Phase A handover · 7 December 2026

## Working baseline

The Next.js frontend connects registration, story, map, four sequential rooms, gate escape, results and a local leaderboard. One Zustand store manages progression, inventory and scores. The campaign caps scores at 100 per room and 400 overall and saves sessions in LocalStorage.

| Room | Current gameplay | Important files under `frontend/src/` |
| --- | --- | --- |
| Classroom | Inspect hotspots, solve three fixed riddles, open the drawer and use the key | [Engine](frontend/src/engine/classroom.ts), [scene](frontend/src/features/classroom/ClassroomScene.tsx), [riddle panel](frontend/src/features/classroom/RiddlePanel.tsx) |
| Library | Recall three timed sequences using six symbol buttons | [Engine](frontend/src/engine/library.ts), [scene](frontend/src/features/library/LibraryScene.tsx) |
| Corridor | Cross a 7×7 maze with energy, noise, traps, a stationary monster and a periodically shifting wall | [Engine](frontend/src/engine/corridor.ts), [scene](frontend/src/features/corridor/CorridorScene.tsx), [maze grid](frontend/src/features/corridor/CorridorMazeGrid.tsx) |
| Science Laboratory | Toggle three mirrors on a 5×5 grid and trace the beam to the target | [Engine](frontend/src/engine/laboratory.ts), [scene](frontend/src/features/laboratory/LabScene.tsx), [laser grid](frontend/src/features/laboratory/LabLaserGrid.tsx) |

- [Routes](frontend/src/app/), [fixtures](frontend/src/data/), [shared game UI](frontend/src/components/game/) and the [session store](frontend/src/stores/useGameStore.ts) connect the rooms.
- [Audio](frontend/src/services/audio.ts) synthesizes sound effects. The music toggle stores a preference, but the service has no background playback. `public/audio/` lacks `ambient-midnight.mp3`, `sfx-ui-click.mp3`, `sfx-unlock.mp3`, `sfx-error.mp3` and `sfx-victory.mp3`. `public/images/` contains only a placeholder file, and the existing scenes use inline SVG artwork.
- The [leaderboard service](frontend/src/services/leaderboard.ts) uses LocalStorage. Express, Supabase, shared online rankings and deployment are future work.
- Missing local artwork listed by the source includes the [school exterior](frontend/src/components/game/SchoolMidnightBackdrop.tsx:12), [story scenes, floor plan and avatars](frontend/src/data/gameMetadata.ts:269), and room backdrops for [Classroom](frontend/src/data/classroomRiddles.ts:53), [Library](frontend/src/data/libraryChallenge.ts:134), [Corridor](frontend/src/data/corridorMaze.ts:56) and [Lab](frontend/src/data/laboratoryPuzzle.ts:89).

## Verification

| Check in `frontend/` | Result |
| --- | --- |
| `npm test` | Default launch blocked by sandbox access to an ancestor directory. The existing suite passed with equivalent Vitest settings supplied inline: **42 tests in 5 files**. The corridor solver verified 14 safe moves and the lab solver verified 3 rotations. |
| `npx tsc --noEmit` | Passed, exit 0 |
| `npm run lint` | Passed, exit 0, no warnings |
| `npm run build` | Passed, exit 0, 16/16 pages generated. Next.js warned that it ignored the home-directory lockfile. |
| [Playwright suite](frontend/e2e/escape-campaign.spec.ts) | Initial production-preview run: **1 passed, 1 failed**. Route guards and overflow checks passed on four shell routes at five desktop and mobile viewport sizes, with zero captured console or page errors in that test. The campaign test stalled in the Corridor after 7 accepted moves without collecting the key. |
| Playwright campaign rerun | **1 passed** with a temporary 90 ms browser action delay. It verified both the 400/400 and 370/400 runs, saved progress, Play Again and the local leaderboard, with zero captured console or page errors. |

The Corridor input handler discards inputs less than 70 ms apart. The campaign test clicks through all 14 moves without waiting for each move to register, and the paced rerun passed with the original assertions. The preview used localhost port 43127 because port 3000 was already occupied. The responsive test checks overflow. A visual comparison with Stitch and a full mobile playthrough are still unverified. [Input handler](frontend/src/features/corridor/CorridorScene.tsx:146) · [Test clicks](frontend/e2e/escape-campaign.spec.ts:158)

References reviewed include [AGENTS.md](AGENTS.md), the [frontend audit](docs/frontend-audit.md), the [enhancement plan](docs/gameplay-enhancement-plan.md) and the [prior testing report](docs/testing-report.md).

## Local checkpoint

`game/` and `frontend/` have no Git metadata. A project-only status check confirmed there is no local worktree. The [source archive](DETENTION-baseline-2026-12-07.zip) is the fallback checkpoint. All 175 archived files were verified against the source with SHA-256. It includes the lockfile, designs and docs and excludes installed dependencies, generated caches and reports, and environment/key paths. Archive SHA-256 is `430CAF61DEA4C77D5F1033617DDB1B8199119B967B419BC4388A907921B2081A`.

## Remaining phases

1. **B–E** — Upgrade Classroom investigation first, then Library spatial memory, Corridor stealth and Lab optics, one room at a time. Preserve campaign progress and validate puzzle solvability as each room changes.
2. **F** — Improve shared animations, music and cinematic transitions.
3. **G–H** — Build the Express API, add Supabase database/auth and the shared leaderboard, then integrate, test, deploy and prepare the school submission.

Phase B requires approval to start.
