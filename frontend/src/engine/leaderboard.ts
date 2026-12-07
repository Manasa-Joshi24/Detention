import type {
  AvatarId,
  LeaderboardEntry,
  LeaderboardSnapshot,
  LevelScores,
  RankedLeaderboardEntry,
} from '@/types';
import { clampScore, computeTotalScore, getAchievementForScore } from '@/utils';

const VALID_AVATAR_IDS: readonly AvatarId[] = ['leo', 'maya', 'zane', 'aria'];

function isValidAvatarId(value: unknown): value is AvatarId {
  return (
    typeof value === 'string' && VALID_AVATAR_IDS.includes(value as AvatarId)
  );
}

/**
 * Validates and sanitizes a raw persisted leaderboard entry.
 * Returns null for incomplete, corrupted, or invalid entries.
 */
export function validateLeaderboardEntry(
  raw: unknown,
): LeaderboardEntry | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const candidate = raw as Partial<LeaderboardEntry>;

  if (
    typeof candidate.sessionId !== 'string' ||
    candidate.sessionId.trim().length < 3 ||
    typeof candidate.playerId !== 'string' ||
    candidate.playerId.trim().length < 3 ||
    typeof candidate.playerName !== 'string' ||
    candidate.playerName.trim().length < 2
  ) {
    return null;
  }

  if (!isValidAvatarId(candidate.avatarId)) {
    return null;
  }

  const rawScores = candidate.levelScores as Partial<LevelScores> | undefined;
  if (!rawScores || typeof rawScores !== 'object') {
    return null;
  }

  const s1 = rawScores[1];
  const s2 = rawScores[2];
  const s3 = rawScores[3];
  const s4 = rawScores[4];

  if (
    typeof s1 !== 'number' ||
    typeof s2 !== 'number' ||
    typeof s3 !== 'number' ||
    typeof s4 !== 'number' ||
    !Number.isFinite(s1) ||
    !Number.isFinite(s2) ||
    !Number.isFinite(s3) ||
    !Number.isFinite(s4)
  ) {
    return null;
  }

  const levelScores: LevelScores = {
    1: clampScore(s1, 100),
    2: clampScore(s2, 100),
    3: clampScore(s3, 100),
    4: clampScore(s4, 100),
  };

  const totalScore = computeTotalScore(levelScores);

  if (
    typeof candidate.durationSeconds !== 'number' ||
    !Number.isFinite(candidate.durationSeconds) ||
    candidate.durationSeconds < 0
  ) {
    return null;
  }

  if (
    typeof candidate.completedAt !== 'number' ||
    !Number.isFinite(candidate.completedAt) ||
    candidate.completedAt <= 0
  ) {
    return null;
  }

  const achievement = getAchievementForScore(totalScore);

  return {
    sessionId: candidate.sessionId.trim(),
    playerId: candidate.playerId.trim(),
    playerName: candidate.playerName.trim().slice(0, 30),
    avatarId: candidate.avatarId,
    levelScores,
    totalScore,
    durationSeconds: Math.floor(candidate.durationSeconds),
    completedAt: Math.floor(candidate.completedAt),
    achievementTitle: achievement.title,
    gameVersion:
      typeof candidate.gameVersion === 'string' && candidate.gameVersion.trim()
        ? candidate.gameVersion.trim()
        : '1.0.0-mvp',
  };
}

/**
 * Deterministic comparator matching docs/detailed-design.md Section 8:
 * 1. Higher totalScore first
 * 2. Shorter durationSeconds first
 * 3. Earlier completedAt timestamp first
 * 4. sessionId lexicographical tie-breaker
 */
export function compareLeaderboardEntries(
  a: LeaderboardEntry,
  b: LeaderboardEntry,
): number {
  if (b.totalScore !== a.totalScore) {
    return b.totalScore - a.totalScore;
  }
  if (a.durationSeconds !== b.durationSeconds) {
    return a.durationSeconds - b.durationSeconds;
  }
  if (a.completedAt !== b.completedAt) {
    return a.completedAt - b.completedAt;
  }
  return a.sessionId.localeCompare(b.sessionId);
}

export function deduplicateBySessionId(
  entries: readonly LeaderboardEntry[],
): LeaderboardEntry[] {
  const seen = new Set<string>();
  const unique: LeaderboardEntry[] = [];
  for (const entry of entries) {
    if (!seen.has(entry.sessionId)) {
      seen.add(entry.sessionId);
      unique.push(entry);
    }
  }
  return unique;
}

export function selectBestPerPlayer(
  entries: readonly LeaderboardEntry[],
): LeaderboardEntry[] {
  const bestByPlayer = new Map<string, LeaderboardEntry>();
  for (const entry of entries) {
    const existing = bestByPlayer.get(entry.playerId);
    if (!existing || compareLeaderboardEntries(entry, existing) < 0) {
      bestByPlayer.set(entry.playerId, entry);
    }
  }
  return Array.from(bestByPlayer.values());
}

export function buildLeaderboardSnapshot(
  allEntries: readonly LeaderboardEntry[],
  currentPlayerId?: string | null,
  limit = 50,
): LeaderboardSnapshot {
  const uniqueSessions = deduplicateBySessionId(allEntries);
  const bestPerPlayer = selectBestPerPlayer(uniqueSessions);
  const sorted = [...bestPerPlayer].sort(compareLeaderboardEntries);

  const ranked: RankedLeaderboardEntry[] = sorted.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));

  const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
  const topEntries = ranked.slice(0, safeLimit);

  let currentPlayerRank: number | null = null;
  let currentPlayerEntry: RankedLeaderboardEntry | null = null;

  if (currentPlayerId && currentPlayerId.trim()) {
    const found = ranked.find((r) => r.playerId === currentPlayerId.trim());
    if (found) {
      currentPlayerRank = found.rank;
      currentPlayerEntry = found;
    }
  }

  return {
    topEntries,
    totalPlayers: ranked.length,
    currentPlayerRank,
    currentPlayerEntry,
  };
}
