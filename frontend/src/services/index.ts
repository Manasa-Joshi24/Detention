export {
  apiClient,
  ApiClientError,
  getApiBaseUrl,
  type BackendChallengeSeeds,
  type BackendCompleteLevelResponse,
  type BackendFinalizeResponse,
  type BackendGameSessionRecord,
  type BackendLeaderboardResponse,
  type BackendLevelResultRecord,
  type BackendPlayerRecord,
} from './apiClient';
export {
  audioService,
  MISSING_AUDIO_ASSETS,
  type AudioCue,
  type CinematicDirection,
  type MissingAudioAsset,
} from './audio';
export {
  ensureAnonymousSession,
  getSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
  refreshSupabaseAccessToken,
} from './supabaseClient';
export {
  GAME_VERSION,
  LEADERBOARD_STORAGE_KEY,
  leaderboardService,
  LocalLeaderboardRepository,
  type LeaderboardRepository,
} from './leaderboard';
export {
  createSafeLocalStorage,
  DEFAULT_SOUND_PREFERENCES,
  GAME_SESSION_STORAGE_KEY,
  isBrowserStorageAvailable,
  loadSoundPreferences,
  readStorageJson,
  removeStorageKey,
  saveSoundPreferences,
  SOUND_PREFERENCES_STORAGE_KEY,
  writeStorageJson,
} from './storage';
