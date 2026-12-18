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

const IST_TIME_ZONE = 'Asia/Kolkata';
const finishedTimeFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST_TIME_ZONE, hour: 'numeric', minute: '2-digit', hour12: true,
});
// Parts are reassembled as "18 Dec 2026": en-GB would print "Sept", en-US orders month first.
const finishedDateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: IST_TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric',
});
const finishedFullFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST_TIME_ZONE, dateStyle: 'long', timeStyle: 'short',
});

/**
 * Formats when a run finished, in IST (matching the daily leaderboard reset):
 * a clock time for the daily board ("9:14 PM"), a date for all-time ("18 Dec 2026").
 */
export function formatFinishedAt(completedAt: number, mode: 'time' | 'date'): string {
  if (!Number.isFinite(completedAt) || completedAt <= 0) return '--';
  const date = new Date(completedAt);
  return mode === 'time'
    ? finishedTimeFormat.format(date).toUpperCase()
    : formatDayMonthYear(date);
}

function formatDayMonthYear(date: Date): string {
  const parts = finishedDateFormat.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('day')} ${part('month')} ${part('year')}`;
}

/** Full IST date and time for tooltips and machine-readable labels. */
export function formatFinishedAtFull(completedAt: number): string {
  if (!Number.isFinite(completedAt) || completedAt <= 0) return '';
  return `${finishedFullFormat.format(new Date(completedAt))} IST`;
}
