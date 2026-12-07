import type { LevelId } from '@/types';

const DEFAULT_MAX_LEVEL_SCORE = 100;
const DEFAULT_MAX_TOTAL_SCORE = 400;
const CAMPAIGN_LEVEL_IDS: readonly LevelId[] = [1, 2, 3, 4];

/**
 * Clamps a numeric score into a whole integer within [0, maxScore].
 */
export function clampScore(
  score: number,
  maxScore: number = DEFAULT_MAX_LEVEL_SCORE,
): number {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return 0;
  }

  const safeMax = Math.floor(maxScore);
  const rounded = Math.round(score);
  return Math.min(safeMax, Math.max(0, rounded));
}

/**
 * Computes the cumulative campaign score across levels 1-4, clamping each
 * level to [0, 100] and the total to [0, 400].
 */
export function computeTotalScore(
  levelScores: Partial<Record<LevelId, number>> | Record<number, number>,
): number {
  const sum = CAMPAIGN_LEVEL_IDS.reduce((total, levelId) => {
    const rawScore = levelScores[levelId];
    if (typeof rawScore !== 'number') {
      return total;
    }
    return total + clampScore(rawScore, DEFAULT_MAX_LEVEL_SCORE);
  }, 0);

  return clampScore(sum, DEFAULT_MAX_TOTAL_SCORE);
}

/**
 * Formats a score for tabular monospace HUD badges (e.g., "090 / 400").
 */
export function formatScoreDisplay(
  score: number,
  maxScore: number = DEFAULT_MAX_TOTAL_SCORE,
): string {
  const safeMax =
    Number.isFinite(maxScore) && maxScore > 0
      ? Math.floor(maxScore)
      : DEFAULT_MAX_TOTAL_SCORE;
  const clamped = clampScore(score, safeMax);
  const padWidth = Math.max(3, String(safeMax).length);
  return `${String(clamped).padStart(padWidth, '0')} / ${safeMax}`;
}
