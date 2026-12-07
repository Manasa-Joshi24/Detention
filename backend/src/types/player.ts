export type AvatarId = 'leo' | 'maya' | 'zane' | 'aria';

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
}
