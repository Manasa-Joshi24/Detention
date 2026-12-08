# DETENTION: THE MIDNIGHT ESCAPE — Backend API Reference (Phase 3.2)

Base URL: `http://localhost:5000/api`

All responses use a consistent JSON envelope:
- **Success:** `{ "success": true, "data": ... }`
- **Error:** `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`

---

## Authentication (Temporary Session Credentials)

Until Supabase Auth is integrated (Phase 6+), session-specific endpoints require the `sessionToken` returned once by `POST /api/sessions`:
- `Authorization: Bearer <sessionToken>` **or**
- `x-session-token: <sessionToken>`

`playerId` and `sessionId` alone do **not** grant access to session state or mutations.

---

## Endpoints

### 1. Health Check
`GET /api/health`

**Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "service": "detention-backend",
    "environment": "development",
    "version": "1.0.0-mvp",
    "uptimeSeconds": 12,
    "timestamp": "2026-12-07T10:30:00.000Z"
  }
}
```

### 2. Register Player
`POST /api/players`

**Request:**
```json
{
  "playerName": "Maya Lin",
  "avatarId": "maya"
}
```
- `playerName`: 2–20 chars (trimmed). Duplicate nicknames are allowed for distinct players.
- `avatarId`: `"leo" | "maya" | "zane" | "aria" | "elias" | "ravi" | "noah" | "imani" | "sofia" | "freya"`.
- Re-registering while authenticated as the same Supabase user updates that player's nickname and avatar instead of returning the stale profile.
- If the database has not yet applied `supabase/migrations/004_expand_avatar_roster.sql`, an extended avatar is safely replaced with `maya` and the response includes `avatarFallback` so the client can tell the player. The response is `201` either way.

**Response `201 Created`:**
```json
{
  "success": true,
  "data": {
    "player": {
      "id": "b6d0d5a2-...",
      "playerName": "Maya Lin",
      "normalizedName": "maya lin",
      "avatarId": "maya",
      "createdAt": 1796639400000,
      "updatedAt": 1796639400000
    },
    "avatarFallback": {
      "requested": "elias",
      "applied": "maya"
    }
  }
}
```

`avatarFallback` is omitted when the requested avatar was persisted as-is.

### 3. Create Game Session
`POST /api/sessions`

**Request:**
```json
{
  "playerId": "b6d0d5a2-..."
}
```

**Response `201 Created`:**
```json
{
  "success": true,
  "data": {
    "session": {
      "sessionId": "f1a9c3e0-...",
      "playerId": "b6d0d5a2-...",
      "playerName": "Maya Lin",
      "avatarId": "maya",
      "status": "in_progress",
      "currentLevel": 1,
      "unlockedLevels": [1],
      "completedLevels": [],
      "levelScores": { "1": 0, "2": 0, "3": 0, "4": 0 },
      "levelResults": {},
      "totalScore": 0,
      "inventory": [],
      "mainGateUnlocked": false,
      "challengeSeeds": {
        "sessionSeed": "8c2f...",
        "library": "4a91..."
      },
      "startedAt": 1796639401000,
      "completedAt": null,
      "finalResult": null,
      "revision": 1,
      "gameVersion": "1.0.0-mvp"
    },
    "sessionToken": "base64url-token-returned-once"
  }
}
```

### 4. Get Session State
`GET /api/sessions/:id` *(Requires Session Token)*

Returns `{ "success": true, "data": { "session": { ... } } }`.

### 5. Complete Level (Server-Side Validation & Scoring)
`POST /api/sessions/:id/levels/:level/complete` *(Requires Session Token)*

Levels must be completed sequentially (`1 -> 2 -> 3 -> 4`). Scores are computed deterministically on the server under `gameVersion` (`1.0.0-mvp`).

#### Level 1 — The Classroom
```json
{
  "durationSeconds": 45,
  "payload": {
    "answers": {
      "blackboard": "clock",
      "notebook": "piano",
      "textbook": "towel"
    },
    "wrongAnswers": 1,
    "hintsUsed": ["notebook"],
    "drawerOpened": true,
    "keyCollected": true,
    "doorUnlocked": true
  }
}
```

#### Level 2 — The Library
```json
{
  "durationSeconds": 60,
  "payload": {
    "rounds": [
      { "round": 1, "seed": "r1-seed", "submittedSequence": ["star", "moon", "clover"] },
      { "round": 2, "seed": "r2-seed", "submittedSequence": ["triangle", "circle", "star", "diamond"] },
      { "round": 3, "seed": "r3-seed", "submittedSequence": ["moon", "moon", "clover", "star", "triangle"] }
    ],
    "incorrectAttempts": 0,
    "timeoutCount": 0,
    "doorExited": true
  }
}
```

#### Level 3 — The Forbidden Corridor
```json
{
  "durationSeconds": 75,
  "payload": {
    "moves": ["right", "down", "down", "left", "down", "down", "right", "right", "down", "right", "right", "right", "down", "right"],
    "failedAttempts": 0,
    "includeChangingWall": true
  }
}
```

#### Level 4 — The Science Laboratory
```json
{
  "durationSeconds": 35,
  "payload": {
    "rotations": [
      { "row": 2, "col": 2 },
      { "row": 0, "col": 2 },
      { "row": 0, "col": 4 }
    ],
    "failedAttempts": 0
  }
}
```

**Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "sessionId": "f1a9c3e0-...",
    "levelResult": {
      "levelId": 1,
      "score": 90,
      "completed": true,
      "completedAt": 1796639450000,
      "attempts": 2,
      "penalties": 10,
      "durationSeconds": 45,
      "metadata": { "riddlesSolved": 3, "wrongAnswers": 1, "hintsUsed": 1 }
    },
    "levelScores": { "1": 90, "2": 0, "3": 0, "4": 0 },
    "totalScore": 90,
    "unlockedLevels": [1, 2],
    "completedLevels": [1],
    "inventory": ["classroom_key"],
    "currentLevel": 2,
    "mainGateUnlocked": false,
    "revision": 2
  }
}
```

### 6. Finalize Session
`POST /api/sessions/:id/finalize` *(Requires Session Token)*

Requires all 4 levels completed. Computes `totalScore` (`0–400`), `durationSeconds`, and `achievementTitle`, and records the finalized entry on the leaderboard once. Repeated calls are idempotent (`alreadyFinalized: true`).

### 7. Abandon Session
`POST /api/sessions/:id/abandon` *(Requires Session Token)*

Marks an active session as `"abandoned"`. Idempotent if already abandoned; returns `409 CONFLICT` if already completed.

### 8. Get Leaderboard
`GET /api/leaderboard?limit=50&playerId=...&sessionId=...`

Returns only finalized games (best score per player), ranked by:
1. Highest `totalScore`
2. Shortest `durationSeconds`
3. Earliest `completedAt`
4. Deterministic `sessionId` tie-breaker

---

## Validation Limitations (Pre-Full-Stack Integration)

Because the frontend currently runs puzzles locally in Zustand without step-by-step server round-trips:
1. **Penalty/attempt counts** (`wrongAnswers`, `hintsUsed`, `incorrectAttempts`, `timeoutCount`, `failedAttempts`) and **client-supplied round seeds/durations** cannot be independently proven until the frontend fetches round seeds from and posts live puzzle actions to the backend in full-stack integration.
2. **Temporary session tokens** are in-memory/per-session bearer credentials; they will be replaced by Supabase Auth JWTs in Phase 6/7.
