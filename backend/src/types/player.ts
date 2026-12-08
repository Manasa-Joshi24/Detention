export const AVATAR_IDS = ['leo', 'maya', 'zane', 'aria', 'elias', 'ravi', 'noah', 'imani', 'sofia', 'freya'] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];

export interface PlayerRecord {
  id: string;
  authUserId?: string | null;
  playerName: string;
  normalizedName: string;
  avatarId: AvatarId;
  createdAt: number;
  updatedAt: number;
}

export interface RegisterPlayerRequest {
  playerName: string;
  avatarId: AvatarId;
}

export interface RegisterPlayerResponse {
  player: PlayerRecord;
  avatarFallback?: {
    requested: AvatarId;
    applied: AvatarId;
  };
}
