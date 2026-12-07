import { ACHIEVEMENT_BANDS } from '@/data';
import type { AchievementBand } from '@/types';
import { clampScore } from './score';

/**
 * Resolves the achievement band for a total campaign score (0-400).
 * Bands:
 * - 400: Midnight Legend
 * - 350-399: Master Escape Artist
 * - 300-349: Ghost Hunter
 * - 250-299: Fearless Survivor
 * - 200-249: Brave Explorer
 * - 0-199: Lucky Survivor
 */
export function getAchievementForScore(totalScore: number): AchievementBand {
  const clamped = clampScore(totalScore, 400);
  const matched = ACHIEVEMENT_BANDS.find(
    (band) => clamped >= band.minScore && clamped <= band.maxScore,
  );
  return matched ?? ACHIEVEMENT_BANDS[ACHIEVEMENT_BANDS.length - 1];
}

export function formatDurationSeconds(durationSeconds: number): string {
  const safe =
    Number.isFinite(durationSeconds) && durationSeconds > 0
      ? Math.floor(durationSeconds)
      : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
