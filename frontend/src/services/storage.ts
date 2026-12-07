import type { StateStorage } from 'zustand/middleware';
import type { SoundPreferences } from '@/types';

export const GAME_SESSION_STORAGE_KEY = 'detention_midnight_escape_session_v1';
export const SOUND_PREFERENCES_STORAGE_KEY =
  'detention_midnight_escape_sound_v1';

export const DEFAULT_SOUND_PREFERENCES: SoundPreferences = {
  musicEnabled: true,
  sfxEnabled: true,
  reducedMotion: false,
};

export function isBrowserStorageAvailable(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    const testKey = '__detention_storage_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function readStorageJson<T>(key: string, fallback: T): T {
  if (!isBrowserStorageAvailable()) {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorageJson<T>(key: string, value: T): boolean {
  if (!isBrowserStorageAvailable()) {
    return false;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorageKey(key: string): boolean {
  if (!isBrowserStorageAvailable()) {
    return false;
  }

  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function loadSoundPreferences(): SoundPreferences {
  const stored = readStorageJson<Partial<SoundPreferences>>(
    SOUND_PREFERENCES_STORAGE_KEY,
    {},
  );

  return {
    musicEnabled:
      typeof stored.musicEnabled === 'boolean'
        ? stored.musicEnabled
        : DEFAULT_SOUND_PREFERENCES.musicEnabled,
    sfxEnabled:
      typeof stored.sfxEnabled === 'boolean'
        ? stored.sfxEnabled
        : DEFAULT_SOUND_PREFERENCES.sfxEnabled,
    reducedMotion:
      typeof stored.reducedMotion === 'boolean'
        ? stored.reducedMotion
        : DEFAULT_SOUND_PREFERENCES.reducedMotion,
  };
}

export function saveSoundPreferences(preferences: SoundPreferences): boolean {
  return writeStorageJson<SoundPreferences>(
    SOUND_PREFERENCES_STORAGE_KEY,
    preferences,
  );
}

/**
 * SSR-safe StateStorage adapter for Zustand persist middleware.
 */
export function createSafeLocalStorage(): StateStorage {
  return {
    getItem: (name: string): string | null => {
      if (!isBrowserStorageAvailable()) {
        return null;
      }
      try {
        return window.localStorage.getItem(name);
      } catch {
        return null;
      }
    },
    setItem: (name: string, value: string): void => {
      if (!isBrowserStorageAvailable()) {
        return;
      }
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // Ignore quota/security storage write failures cleanly.
      }
    },
    removeItem: (name: string): void => {
      if (!isBrowserStorageAvailable()) {
        return;
      }
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Ignore storage removal failures cleanly.
      }
    },
  };
}
