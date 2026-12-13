import type { AvatarId, LevelScores } from './game';

export type LeaderboardPeriod = 'daily' | 'all-time';

export interface LeaderboardEntry {
  sessionId: string;
  playerId: string;
  playerName: string;
  avatarId: AvatarId;
  levelScores: LevelScores;
  totalScore: number;
  durationSeconds: number;
  completedAt: number;
  achievementTitle: string;
  gameVersion: string;
}

export interface RankedLeaderboardEntry extends LeaderboardEntry {
  rank: number;
}

export interface LeaderboardSnapshot {
  topEntries: RankedLeaderboardEntry[];
  totalPlayers: number;
  currentPlayerRank: number | null;
  currentPlayerEntry: RankedLeaderboardEntry | null;
}

export interface FinalGameResult {
  sessionId: string;
  playerId: string;
  playerName: string;
  avatarId: AvatarId;
  levelScores: LevelScores;
  totalScore: number;
  durationSeconds: number;
  startedAt: number;
  completedAt: number;
  achievementId: string;
  achievementTitle: string;
  gameVersion: string;
}
