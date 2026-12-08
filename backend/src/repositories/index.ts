import { shouldUseSupabase } from '../config';
import type {
  GameSessionRepository,
  LeaderboardRepository,
  LevelResultRepository,
  PlayerRepository,
} from './interfaces';
import {
  InMemoryGameSessionRepository,
  InMemoryLeaderboardRepository,
  InMemoryLevelResultRepository,
  InMemoryPlayerRepository,
} from './memory';
import {
  SupabaseGameSessionRepository,
  SupabaseLeaderboardRepository,
  SupabaseLevelResultRepository,
  SupabasePlayerRepository,
} from './supabase';

export type {
  AtomicLevelCompletionInput,
  GameSessionRepository,
  GameSessionUpdater,
  LeaderboardRepository,
  LevelResultRepository,
  PlayerRepository,
} from './interfaces';
export { AvatarNotSupportedError } from './errors';
export {
  InMemoryGameSessionRepository,
  InMemoryLeaderboardRepository,
  InMemoryLevelResultRepository,
  InMemoryPlayerRepository,
} from './memory';
export {
  SupabaseGameSessionRepository,
  SupabaseLeaderboardRepository,
  SupabaseLevelResultRepository,
  SupabasePlayerRepository,
} from './supabase';

const useSupabase = shouldUseSupabase();

export const playerRepository: PlayerRepository = useSupabase
  ? new SupabasePlayerRepository()
  : new InMemoryPlayerRepository();

export const gameSessionRepository: GameSessionRepository = useSupabase
  ? new SupabaseGameSessionRepository()
  : new InMemoryGameSessionRepository();

export const levelResultRepository: LevelResultRepository = useSupabase
  ? new SupabaseLevelResultRepository()
  : new InMemoryLevelResultRepository();

export const leaderboardRepository: LeaderboardRepository = useSupabase
  ? new SupabaseLeaderboardRepository()
  : new InMemoryLeaderboardRepository();
