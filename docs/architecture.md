# DETENTION: THE MIDNIGHT ESCAPE — Architecture Specification

**Version:** 1.0 | **Status:** Proposed | **Companions:** `PRD.pdf`, `FRD.pdf`, `detailed-design.md`, `agent.md`

## 1. Architectural drivers and decisions

The system is a single connected, browser-based adventure with four sequential puzzle modules, shared progress and a cross-device leaderboard. Favor simplicity, accessibility and reliable score storage over 3D graphics or complex frameworks. The architecture uses a vanilla JavaScript SPA, Vite build, Supabase anonymous authentication, Edge Functions (TypeScript/Deno) and PostgreSQL. Static frontend on Vercel or Netlify; Supabase hosts the backend. No separate Node application server. A working leaderboard requires a configured Supabase project and network access.

| Decision | Rationale | Trade-off |
|---|---|---|
| SPA + ES modules | One session and common UI | Explicit lifecycle/cleanup needed |
| Supabase/Postgres | Relational constraints and rankings | Cloud setup and connection required |
| Anonymous Auth | No passwords or email | Identity usually stays in one browser |
| Server-authoritative action commands | Prevent forged totals and duplicate rewards | More network requests; no offline ranked play |
| Persist active state and receipts | Refresh recovery and idempotency | Additional tables and storage |
| One result per room per session | Enforce max 400 | Replay completed levels is summary-only |
| Fixed reference boards | Predictable solvability and testing | Less replay variety; memory randomized |

The per-action backend design is a refinement of the initial blueprint's end-of-level log submission. It is intentionally stronger for timing, retries and persistence. It does not guarantee cheat-proof puzzles visible in the browser.

## 2. Context and container architecture

```mermaid
flowchart TB
  U[Student browser] -->|HTTPS static assets| H[Vercel / Netlify]
  U -->|Anonymous sign-in| A[Supabase Auth]
  U -->|JWT + JSON commands| E[Supabase Edge Functions]
  U --> L[(LocalStorage cache)]
  A -->|Verified user identity| E
  E -->|Restricted transactional RPC| P[(PostgreSQL)]
  P -->|Committed state/results| E
  E -->|Sanitized snapshots/rankings| U
```

Browser: screen controller, shared game engine, rendering level modules, audio and API clients. Backend: JWT verification, input validation, action reducer, server clock, rate limits, transaction interface and sanitized projections. DB: durable state, private puzzle data, action receipts, verified results, derived leaderboard. Trust boundary: all browser values (including actions, timer readings, names and local state) are untrusted. Use HTTPS only in production. Public frontend configuration contains only the project URL and publishable key; backend secret/service-role key lives solely in managed secrets. CORS allows configured frontend origins; it does not replace auth.

## 3. Modules and dependency rules

```mermaid
flowchart LR
  App --> Screens
  App --> Engine
  Screens --> Engine
  Screens --> Renderers[Four level renderers]
  Engine --> State[Public state]
  Engine --> API[Database service]
  Engine --> Cache[Storage service]
  Engine --> Audio[Audio service]
  API --> Auth[Auth service]
  API --> Edge[Edge endpoints]
  Edge --> Rules[Four level reducers + scoring]
  Edge --> RPC[Transactional database commands]
  RPC --> DB[(Postgres)]
```

Screens and levels must not call the database directly. All updates go through `game-engine` -> `database-service`. Each level renderer receives a sanitized state and emits typed actions. Server reducers are pure functions of private state, action and trusted `now`, with RNG supplied by the backend. Reducer outputs include new state, event category, optional verified result and public projection. No DOM/network dependencies in reducers. Tests import pure logic; browser mirrors are presentation-only. Exact folders and gameplay rules are in `detailed-design.md`.

## 4. Data model

```mermaid
erDiagram
  AUTH_USERS ||--o| PLAYERS : identifies
  PLAYERS ||--o{ GAME_SESSIONS : starts
  GAME_SESSIONS ||--o{ LEVEL_STATE : tracks
  GAME_SESSIONS ||--o{ LEVEL_RESULTS : awards
  GAME_SESSIONS ||--o{ ACTION_RECEIPTS : deduplicates
  PLAYERS {
    uuid id PK
    varchar display_name
    timestamptz created_at
  }
  GAME_SESSIONS {
    uuid id PK
    uuid player_id FK
    uuid start_request_id
    text game_version
    bigint revision
    smallint current_level
    text status
    timestamptz started_at
    timestamptz completed_at
  }
  LEVEL_STATE {
    uuid session_id PK,FK
    smallint level_number PK
    jsonb private_state
    timestamptz updated_at
  }
  LEVEL_RESULTS {
    uuid session_id PK,FK
    smallint level_number PK
    smallint score
    integer attempts
    integer duration_seconds
    jsonb summary
    timestamptz completed_at
  }
  ACTION_RECEIPTS {
    uuid session_id PK,FK
    uuid action_id PK
    text request_hash
    bigint applied_revision
    jsonb response
    timestamptz created_at
  }
```

`level_state` and `action_receipts` are private; neither is readable by the frontend. Store only sanitized summaries in results. `challenge_seed` is optional for reproducible non-memory configurations; never reveal a seed that predicts memory sequences. `game_version` pins rule configuration. If rules change, keep old version until active sessions finish or mark incompatible sessions abandoned with clear notice.

### 4.1 Schema migration baseline (SQL)

```sql
create table public.players (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name varchar(30) not null check (char_length(trim(display_name)) between 2 and 30),
  created_at timestamptz not null default now()
);
create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  start_request_id uuid not null,
  game_version text not null default '1.0',
  revision bigint not null default 0 check (revision >= 0),
  current_level smallint not null default 1 check (current_level between 1 and 4),
  status text not null default 'in_progress' check (status in ('in_progress','completed','abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (player_id,start_request_id),
  check ((status = 'completed') = (completed_at is not null)),
  check (completed_at is null or completed_at >= started_at)
);
create unique index one_active_session_per_player on public.game_sessions(player_id)
  where status = 'in_progress';
create index sessions_rank_idx on public.game_sessions(status,player_id);
create table public.level_state (
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  level_number smallint not null check (level_number between 1 and 4),
  private_state jsonb not null check (jsonb_typeof(private_state) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (session_id,level_number)
);
create table public.level_results (
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  level_number smallint not null check (level_number between 1 and 4),
  score smallint not null check (score between 0 and 100),
  attempts integer not null check (attempts >= 1),
  duration_seconds integer not null check (duration_seconds >= 0),
  summary jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default now(),
  primary key (session_id,level_number)
);
create table public.action_receipts (
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  action_id uuid not null,
  request_hash text not null,
  applied_revision bigint not null,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key (session_id,action_id)
);
create index receipt_age_idx on public.action_receipts(created_at);
```

Migration 002: enable RLS on all five tables; revoke all table privileges from `public`, `anon`, `authenticated`. API-only access in this design (no direct client selects). Grant backend service-role privileges as needed; never expose the key. Implement RPCs with explicit service-role-only execution privileges (`REVOKE EXECUTE ... FROM PUBLIC, anon, authenticated; GRANT EXECUTE ... TO service_role;`), locked search path and schema-qualified names. No public view exposing raw results, player UUIDs or private state. SQL migration 003 must implement atomic start/commit/abandon operations; schema above alone is not the completed backend.

## 5. HTTP contracts

All commands require a verified anonymous/authenticated JWT. `leaderboard` may be exposed without authentication through a narrowly scoped, rate-limited endpoint; no direct SQL access. Use JSON responses. Inputs validated for exact action type, fields, bounds and size (target 8 KiB max/action). Use UUID request IDs. No user ID or score accepted as authoritative client input.

| Method / function | Request | Success response |
|---|---|---|
| POST `/start-game` | `{displayName,requestId}` | `{state}`; same request returns existing session |
| POST `/enter-level` | `{sessionId,levelNumber,actionId,expectedRevision}` | `{state}`; initializes only next room or resumes its state |
| POST `/game-action` | `{sessionId,levelNumber,actionId,expectedRevision,type,payload}` | `{state,event,result?}` |
| GET `/get-session?sessionId=...` | JWT | `{state}`; reconciles timeout first |
| POST `/abandon-game` | `{sessionId,actionId,expectedRevision}` | `{state}` with abandoned status |
| GET `/leaderboard` | optional auth | `{entries:[{rank,displayName,totalScore,durationSeconds}],myRank?}` |

`myRank`, when authenticated, is calculated from all best attempts before top-50 limit; optional if not completed. The result for a duplicate successful request can be a historical receipt; client ignores snapshots older than current revision and fetches current state. `enter-level` for completed rooms returns read-only summary, not a new attempt. Starting a new session while one active exists requires explicit abandonment; backend rejects otherwise. Start request idempotency survives loss of response. Sanitize name via trim and length, render text safely, reject control characters and apply basic nickname moderation before public ranking.

```json
{
  "sessionId": "uuid",
  "levelNumber": 3,
  "actionId": "uuid",
  "expectedRevision": 18,
  "type": "move",
  "payload": { "direction": "right" }
}
```

Response envelope: `state` includes session ID, revision, serverNow, public state as defined in detailed design; `event` is e.g. `moved`, `wrong_answer`, `timeout`, `level_completed`; `result` contains verified score, penalty summary, next level or game-completed flag. Errors use `{error:{code,message,retryable},state?}`. HTTP 400 invalid schema, 401 invalid JWT, 403 ownership, 404 unknown session, 409 state/phase/revision conflict, 429 rate limited, 503 temporary failure. Use 200 for normal game failures.

## 6. Command transaction and concurrency

```mermaid
sequenceDiagram
  participant B as Browser
  participant E as Edge Function
  participant D as PostgreSQL
  B->>E: JWT, actionId, expectedRevision, action
  E->>E: Verify JWT and schema
  E->>D: Read owned session, private state, receipt
  D-->>E: Snapshot
  E->>E: Check revision, compute reducer using server clock
  E->>D: Commit RPC (expected revision + computed changes)
  Note over D: Lock session row; verify owner, receipt, revision, status, level and deadline guards; insert result once; update state; insert receipt atomically
  D-->>E: Committed response or conflict
  E-->>B: Sanitized state/result
```

Use `SELECT ... FOR UPDATE` inside transaction RPC. In RPC re-check receipt before revision; if same UUID with different request hash reject; if same hash return receipt. Reject stale revision (unless duplicate); no partial updates. Use database time for timing guards and session timestamps; if deadline changed between reducer read and commit, return conflict and recompute against current time rather than accepting a stale answer. The Edge Function is trusted to compute rules, but RPC still verifies progression/constraints. On verified completion insert result without overwriting; advance current_level or set completed only if all four results exist. Do not implement as independent REST writes. Timeout reconciliation is an idempotent transition under the same lock/revision, triggered by fetch or command; a stale input after reconciliation gets fresh state. Receipts and result insertion commit together. If a response is lost, retry same action ID. A concurrent tab receives conflict and must resync. Serialize mutations client-side.

## 7. Leaderboard query baseline

```sql
with games as (
 select s.id session_id,s.player_id,p.display_name,
        sum(r.score)::integer total_score,
        floor(extract(epoch from s.completed_at-s.started_at))::integer duration_seconds
 from public.game_sessions s
 join public.players p on p.id=s.player_id
 join public.level_results r on r.session_id=s.id
 where s.status='completed'
 group by s.id,s.player_id,p.display_name,s.started_at,s.completed_at
 having count(*)=4
), best as (
 select *,row_number() over(partition by player_id
   order by total_score desc,duration_seconds,session_id) as pick
 from games
), ranked as (
 select *,row_number() over(order by total_score desc,duration_seconds,session_id) as rank
 from best where pick=1
)
select rank,display_name,total_score,duration_seconds
from ranked order by rank limit 50;
```

Use a restricted backend RPC for this query. No client-supplied totals. Public rankings share across devices; anonymous identity and ongoing session do not. Ties are deterministic. Changes to a player's nickname update leaderboard display; if preserving historical names is needed, add a snapshot field later. Cache public rankings briefly (e.g. 15 seconds) if needed, invalidate after completion or show refresh. Never cache authenticated responses publicly.

## 8. Security, privacy and operational concerns

- Verify JWT with Supabase Auth, derive UID from token, check ownership for each mutation/read. Service role bypasses RLS so enforce ownership server-side as well. Restrict function privileges and CORS. Do not log JWTs, answer keys or private sequences.
- Apply bounded payloads, per-UID/IP abuse limits (initial target 120 commands/minute with burst allowance), anonymous-signup abuse protection, nickname filtering, output escaping and CSP. Avoid innerHTML for user strings. No secret in `VITE_` config.
- Store nickname only; recommend pseudonyms for students. Provide public privacy notice and deletion contact. Delete player and cascading data on verified deletion. Prune action receipts/private state of closed sessions after 30 days (never active receipts); expire long-inactive sessions as abandoned after 30 days, then apply retention. Keep verified results subject to deletion policy. This is a proposed retention policy to confirm before launch.
- Replay validation does not prevent someone memorizing answers, inspecting disclosed sequences or scripting valid actions. Avoid claims of perfect anti-cheat. Do not use surveillance or device fingerprinting.
- Initial targets: 360px–1920px responsive; 95% normal API actions under 800ms on stable test network; first load under 3s with optimized assets on representative broadband; 50 concurrent students in load test. Targets not measured yet. Network outage disables ranked mutations; recovery fetches authoritative session; no offline leaderboard submission.
- Log request ID, error category, latency, endpoint and status, avoiding sensitive payloads. Track completion rates, abandon rates and duplicate/stale counts. Supabase backups/export policy to configure; test restore in non-production environment.

## 9. Environment, build and deployment

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_KEY
```

Use `.env.local` for actual public frontend config, commit `.env.example` only. Supabase managed secrets supply backend credentials. Pin package versions and commit lockfile. Suggested scripts: `npm run dev`, `npm run build`, `npm test`, `npm run test:e2e`, `npm run preview`. Use local Supabase CLI/Docker for integration; migration and Edge Function deployment are separate from static build. Enable anonymous sign-in and configure production allowed origins; consider CAPTCHA/abuse protections. Host `dist/`, configure SPA fallback if using path routes (hash routing avoids need). Test from independent browsers/devices against same project. No live account, credentials or deployment created by this specification.

## 10. Verification and release gates

Unit: deterministic reducers, scoring clamping, maze minimum and safe route, reflection and cycle detection. Integration: migration from clean DB, RLS, identity ownership, transactional race/idempotency, timeout reconciliation, leaderboard and deletion. E2E: four levels in one session, retry/refresh, keyboard/mobile, reduced motion, two independent devices' scores, network loss. CI executes unit/build and isolated integration/E2E where local backend configured. Release after actual evidence, not mock leaderboard. The `agent.md` defines build order and agent constraints.
