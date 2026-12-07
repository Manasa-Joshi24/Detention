# DETENTION: THE MIDNIGHT ESCAPE — Detailed Design

**Version:** 1.0 | **Status:** Proposed implementation baseline | **Audience:** Developers and testers

Companions: `PRD.pdf`, `FRD.pdf`, `architecture.md`, `agent.md`. This document specifies implementation behavior, not an already implemented game.

## 1. Core design decisions

- One single-page adventure; four ordered rooms, one session, one inventory and one cumulative score. No independent level games.
- Vanilla HTML/CSS/JavaScript ES modules, Vite for local development/build, Supabase Auth (anonymous), PostgreSQL and Edge Functions (TypeScript/Deno). No frontend framework required.
- Ranked gameplay is online and server-authoritative. Browser-only practice, if added later, never affects rankings. LocalStorage stores a recoverable snapshot and pending request, not authoritative scores.
- Score range 0–100 per room; 0–400 per completed session. A completed level is immutable. Restarting a room retains its penalties; restarting the game abandons the old session and creates a new one.
- Coordinates use zero-based `[row,column]`; movement is cardinal. All clocks and deadlines in UTC on the server. Display time is local elapsed duration, not wall-clock midnight.

## 2. Source tree

```text
detention-midnight-escape/
  index.html
  package.json
  package-lock.json
  .env.example
  .gitignore
  README.md
  public/assets/
    images/{backgrounds,characters,objects,icons}/
    audio/
    LICENSES.md
  src/
    app.js
    config.js
    css/{main,theme,components,animations,responsive}.css
    css/levels/{classroom,library,corridor,laboratory}.css
    core/{game-engine,game-state,level-manager,score-manager,timer,event-log}.js
    screens/{welcome,registration,introduction,level-map,level-complete,final-escape,leaderboard}.js
    levels/{classroom,library,corridor,laboratory}.js
    services/{supabase-client,auth-service,database-service,storage-service,audio-service}.js
    utils/{helpers,validators}.js
  supabase/
    config.toml
    migrations/001_schema.sql
    migrations/002_security.sql
    migrations/003_transactional_commands.sql
    functions/
      start-game/index.ts
      enter-level/index.ts
      game-action/index.ts
      get-session/index.ts
      abandon-game/index.ts
      leaderboard/index.ts
      _shared/{auth,contracts,validation,scoring,engine}.ts
      _shared/levels/{classroom,library,corridor,laboratory}.ts
      _shared/data/{riddles,maze,laser}.ts
  tests/
    unit/{classroom,library,corridor,laboratory,scoring}.test.js
    integration/{api,security,persistence}.test.js
    e2e/escape.spec.js
  docs/{PRD.pdf,FRD.pdf,detailed-design.md,architecture.md,agent.md}
```

Use explicit route/controller lifecycle; destroy listeners and timers on unmount. The UI may preview a move but only server-confirmed results advance state. Store secret riddle answers and active unrevealed memory sequences exclusively on the backend. Keep only one authoritative rules implementation on the server; frontend helpers may render/predict but cannot settle results.

## 3. Screen and state model

```mermaid
stateDiagram-v2
  [*] --> Welcome
  Welcome --> Register: Start
  Register --> Intro: authenticated session
  Welcome --> Map: resume session
  Intro --> Map
  Map --> Playing: enter next room
  Playing --> Map: back to map
  Playing --> Playing: valid action / retry
  Playing --> Complete: validated completion
  Complete --> Map: Continue (rooms 1–3)
  Complete --> Escape: Continue (room 4)
  Escape --> Results
  Results --> Leaderboard
  Leaderboard --> Welcome
  Results --> Register: Play again
```

The map displays the four rooms in story order. Finished rooms show a read-only summary; locked rooms are disabled. Navigation must never reset timers or penalties. Refresh restores the session from the server, then the correct view. If server status is completed, show results/escape rather than reopening a puzzle. Back to map does not pause server time. Abandon/restart requires confirmation; cancel leaves the session intact.

### Common HUD and screen details

| Screen | Controls and behavior |
|---|---|
| Welcome | Title, animated midnight clock, Start, Resume if available, leaderboard, mute |
| Registration | Nickname 2–30 trimmed characters; inline errors, submit disabled while pending |
| Intro | Three short story panels, Next/Skip, proceed to map |
| Map | Room status, progress (completed count / 4), total, enter next room, restart |
| Gameplay | HUD, instructions, room controls, back to map, mute; relevant timer/energy/rotations |
| Completion | Verified points, penalties, cumulative total, next room button |
| Escape | Gate-opening animation; skip/reduced-motion alternative; no extra score |
| Results | Four scores, total, duration, achievement, rank if available, Play Again, leaderboard |
| Leaderboard | Best game per anonymous player, top 50, loading/empty/error/retry states |

Render server text using `textContent`, never untrusted HTML. Focus the heading on navigation, keep visible focus indicators, use aria-live for scores and failures, label all symbol buttons, and supply touch controls. Use CSS variables for midnight black `#090814`, blue `#17152E`, purple `#291C45`, glow `#A855F7`, success `#22C55E`, danger `#EF4444`. Check contrast, use text/icons alongside colors, respect `prefers-reduced-motion`, and avoid rapid flashing. Music starts after user gesture; persist mute locally. Backgrounds can be CSS/SVG until licensed assets exist.

### Public state contract (example)

```js
{
  sessionId: 'uuid', playerName: 'Night Owl', gameVersion: '1.0',
  status: 'in_progress', revision: 12, currentLevel: 2,
  completedLevels: [1], levelScores: { 1: 90 }, totalScore: 90,
  inventory: ['classroom_key', 'library_pass'],
  startedAt: 'ISO timestamp', serverNow: 'ISO timestamp',
  levelState: { round: 1, phase: 'input', answerDeadline: 'ISO timestamp' }
}
```

Inventory is derived from verified state/results; no client-side access grants. Level state returned is a sanitized projection; never return private answer keys or unrevealed sequences. `game-engine` serializes actions, calls the service and renders snapshots. `score-manager` displays server values; `timer` derives countdown from server deadline plus measured clock offset and requests state refresh at expiry. `storage-service` caches session ID, view, revision, mute, and at most one pending action with UUID; never store backend secrets.

## 4. Level 1 — Classroom (FR-10 to FR-14)

Narrative: student wakes at midnight; the teacher's drawer contains the classroom key and a note directing them to the library.

- Objects: blackboard, notebook, textbook, drawer and door. Clue objects expose a riddle panel. Three riddles must be discovered and solved; answer accepted only for discovered unsolved riddle. Clicking again is harmless.
- Initial fixture: hands but cannot clap -> clock (a clock); many keys but cannot open a door -> piano (a piano); gets wetter as it dries -> towel (a towel). Server normalizes NFKC, trims, lowercases, collapses whitespace and removes terminal punctuation; uses explicit alias list, not substring matching. Validate max 100 characters.
- Hint available once per riddle, incurs 5 points only first time. Wrong answer incurs 5. Blank submissions are UI validation errors, not incorrect answers. No required time limit. All three solved -> drawer can open -> key can be collected -> door can unlock and complete. Missing prerequisite returns a no-op explanatory error.

State: `discoveredIds`, `solvedIds`, `hintedIds`, `wrongAnswers`, `drawerOpen`, `keyCollected`, `completed`. Actions: `inspect_clue{riddleId}`, `answer{riddleId,answer}`, `hint{riddleId}`, `open_drawer`, `collect_key`, `unlock_door`. No full level reset needed; player can retry answers.

Score = `max(0,100 - 5*wrongAnswers - 5*hintedIds.length)`.

Tests: wrong answer then three correct + one hint gives 90; repeated hint or solved answer adds no penalty or reward; drawer and exit reject early use; refresh preserves state.

## 5. Level 2 — Library (FR-20 to FR-24)

Narrative: the ghost librarian grants a corridor pass after the student repeats its secret symbols.

Symbols use stable IDs `star,moon,diamond,clover,triangle,circle` with visible glyph + name. Allow repeated symbols. Generate random sequence server-side using a cryptographically secure RNG; persist it privately per attempt. No predictable public seed for memory.

| Round | Sequence length | Reveal time | Input time |
|---|---:|---:|---:|
| 1 | 3 | 3 sec | 20 sec |
| 2 | 4 | 4 sec | 20 sec |
| 3 | 5 | 5 sec | 25 sec |

State: `round`, `phase` (ready/reveal/input/done), `sequence` (private), `revealUntil`, `answerDeadline`, `mistakes`, `roundAttempt`. `start_round` sets both server deadlines and sends sequence for that reveal only; UI hides sequence at reveal end and unlocks input. On resume during reveal, return remaining reveal and sequence; during input, omit sequence. Client collects exact-length input and allows undo/clear before submit. `submit_sequence{symbols}` accepted only after reveal deadline and before answer deadline, compares entire sequence. Wrong/expired input adds one mistake and returns to ready for same round with a new sequence. Successful input advances round; third success completes. `sync_timeout` reconciles expiration exactly once; server also reconciles expiry before other actions or state fetch. A timeout cannot double-charge via repeat requests. No countdown pause on map/refresh.

Score = `max(0,100 - 10*mistakes)` where mistakes include wrong sequences and timeouts. Invalid payload/early submission is rejected without penalty. Tests: repeated symbol input, early submission, stale request, deadline boundary, retry, refresh, complete all three with one error -> 90. Browser memory cannot be truly protected after reveal (a player could record it).

## 6. Level 3 — Corridor (FR-30 to FR-36)

Narrative: the library pass opens the corridor; the student must take the security key to reach the lab.

```js
const maze = [
 [2,0,1,0,0,0,1],
 [1,0,1,0,1,0,0],
 [0,0,0,0,1,3,0],
 [0,1,1,0,0,0,0],
 [0,4,0,1,1,0,5],
 [0,1,0,0,0,0,1],
 [0,0,0,1,0,0,6]
];
// 0 path; 1 wall; 2 start; 3 trap; 4 key; 5 monster; 6 exit
```

Start [0,0]; key [4,1]; monster [4,6]; exit [6,6]. Energy 24; noise 0; max noise before waking = 5. Four directions via arrows/WASD/touch buttons. No diagonal or teleport. Valid step costs 1 energy, increments moves. A trap costs an additional 3 energy and adds 3 noise each entry; increment total traps. Orthogonal adjacency to monster adds 2 noise per entry (not initial position). Stepping onto monster is an immediate failure. Noise >= 6 or energy <= 0 fails unless the energy becomes exactly 0 on a valid winning exit step; negative energy always fails. Key automatically collected on entry, retained within current attempt. Exit without key is blocked without cost. Invalid wall/out-of-bounds inputs do not cost energy. Traps and monster trigger before completion. On failure disable movement and offer Retry; retry resets board position, energy, noise and key but retains cumulative trap count and failed attempts. Voluntary restart of an active attempt counts as a failure; a retry after already-recorded failure does not add another.

Changing-wall extension (not MVP release blocker): cell [0,4] toggles after every fourth successful move; initially open, closes at move 4, opens at move 8, etc. If occupied at transition defer closing until vacated, using current phase to decide whether to close. No special tiles may toggle. The reference safe route never touches the toggle. Run BFS across `(row,col,key,energy,noise,phase,wallState)` for any changed maps; do not deploy unsolvable maps.

Reference safe solution (14 moves; no traps/noise; 10 energy remains): `R D D L D D R R D R R D R R`. Minimum safe route is 14 for this fixture. Completion score = `max(0,100 - 2*max(0,winningAttemptMoves-14) - 5*totalTraps - 10*failedAttempts)`. All traps in failed attempts count; extra move penalty applies only to winning attempt. State includes position, hasKey, energy, noise, moves, totalTraps, failedAttempts, phase/blocked cell, attemptStatus. Actions `move{direction}`, `restart_attempt`. Tests: safe route -> 100; one failed attempt then safe route -> 90 (if no traps); one trap then fail -> 85; walls, energy boundary, noise, no key, duplicate action, dynamic toggle optional.

## 7. Level 4 — Science laboratory (FR-40 to FR-45)

Narrative: the security key opens the lab. The player redirects a laser to deactivate the main gate lock. Fixed 5x5 reference board, 8 rotations allowed per attempt.

```text
       c0 c1 c2 c3 c4
r0     .  .  M2 .  M3
r1     .  #  .  #  .
r2     E  .  M1 #  .
r3     .  #  .  .  .
r4     .  .  #  .  T
```

Emitter E [2,0] points east. Mirrors M1 [2,2], M2 [0,2], M3 [0,4]. Obstacles # are [1,1],[1,3],[2,3],[3,1],[4,2]. Target T [4,4]. Initial orientations M1 `\`, M2 `\`, M3 `/`; correct orientations `/`, `/`, `\`. One rotation toggles orientation. Minimum solution is three rotations; every mirror must flip. Draw beam through cell centers using SVG; stop before obstacle or at board edge. UI draws sanitized server path and labels each mirror as a button.

| Incoming direction | `/` | `\` |
|---|---|---|
| North | East | West |
| East | North | South |
| South | West | East |
| West | South | North |

```text
trace(board, orientations):
  pos = emitter; dir = east; seen = empty set; path = [pos]
  loop:
    pos = pos + vector(dir)
    if outside(pos): return miss(path, boundary)
    if (pos, dir) in seen: return miss(path, cycle)
    add (pos,dir) to seen; append pos to path
    if obstacle(pos) or emitter(pos): return miss(path, blocked)
    if target(pos): return hit(path)
    if mirror(pos): dir = reflect(dir, orientation(pos))
```

At most 100 in-grid position/direction states. Target hit on rotation 8 is a success, otherwise rotation 8 causes failure. Retry restores initial orientations, zero rotations, retains failed attempts; voluntary restart counts as failure, subsequent Retry after failure does not. Score = `max(0,100 - 5*max(0,winningRotations-3) - 10*failedAttempts)`. State: orientations, rotations, failedAttempts, attemptStatus, beamPath, targetHit. Actions `rotate_mirror{mirrorId}`, `restart_attempt`. Tests: flip all three -> 100, five rotations -> 90, obstacle/boundary/cycle, eighth rotation completion priority, failure/retry, no out-of-grid crash. With this exact three-toggle fixture a solution always has odd rotation parity, so rotation-eight success is a generic-engine test using a different valid board.

## 8. Shared progression and scoring

`clamp(score) = min(100,max(0,score))`. Integer penalties only. On first valid completion, the backend inserts `(session_id,level_number)` result and changes the session revision/current level in the same transaction. Room 4 completion sets `status=completed`, `completed_at=serverNow`. Gate animation is presentation, not an additional gameplay prerequisite or score. `totalScore = SUM(level_results.score)`. The result response includes score and next room. Completed-room replay displays summary only.

Session duration = floor(seconds between server start and completion), includes intro, map, retries and network delays; tie-breaks use this time, then session UUID for stable ordering. Nickname is a display label (not identity). For ranking use one best completed attempt per auth UID, then top 50. Achievement bands: 400 Midnight Legend; 350–399 Master Escape Artist; 300–349 Ghost Hunter; 250–299 Fearless Survivor; 200–249 Brave Explorer; 0–199 Lucky Survivor. A fully completed zero-score game is valid.

## 9. Errors, persistence and testing

- Mutating actions are serialized in the browser; unique UUID and expected revision accompany each request. On a lost response retry same UUID; on stale revision fetch fresh state. Never invent local success. After reload reconcile pending request with server before enabling controls.
- 400 malformed, 401 auth required, 403 ownership, 404 missing, 409 stale/locked/invalid phase, 429 rate limit, 503 retryable server/network. Domain failures (wrong answer, game failure) are valid actions returning updated state, not HTTP errors.
- Show connection banner and disable ranked input when server unreachable; resume when available. Memory deadline may expire during outage; reconcile once. No cross-device continuation for anonymous auth unless account linking is separately implemented.
- Unit tests exercise pure engine reducers/scoring/reflection and BFS fixture. Integration tests use local Supabase for RLS, auth, atomicity, duplicate requests, race between tabs, deadlines and leaderboard. Browser E2E uses seeded test-only fixtures/injected clocks; never ship test bypass to production. Verify desktop and touch viewport, keyboard focus, refresh, final gate and shared leaderboard across independent browser contexts.
- Use real names only if user chooses; registration recommends nickname. Do not collect age, email, school or other personal details. Keep raw action logs private and prune after 30 days via maintenance job; public score records retain nickname and results until deletion policy is applied. Add a clear privacy notice and a contact route before public deployment.

## 10. Definition of done

All mandatory FRD cases pass; four levels in one session; score capped; no duplicate reward; server persists and ranks on two devices; responsive UX; no secret keys shipped; all assets licensed; README has setup and deployment; test report records actual results. Optional changing wall is clearly labeled if not implemented. No claim of production readiness before tests and deployment succeed.
