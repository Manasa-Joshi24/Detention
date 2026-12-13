import type { LevelScores } from './game';
import type { AvatarId } from './player';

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

export interface LeaderboardQuery {
  period?: 'daily' | 'all-time';
  limit?: number;
  offset?: number;
  playerId?: string;
  sessionId?: string;
}

export interface LeaderboardResponse extends LeaderboardSnapshot {
  gameVersion: string;
  generatedAt: number;
}
