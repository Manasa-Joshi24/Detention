export interface AchievementBand {
  id: string;
  title: string;
  minScore: number;
  maxScore: number;
}

export const ACHIEVEMENT_BANDS: readonly AchievementBand[] = [
  {
    id: 'midnight_legend',
    title: 'Midnight Legend',
    minScore: 400,
    maxScore: 400,
  },
  {
    id: 'master_escape_artist',
    title: 'Master Escape Artist',
    minScore: 350,
    maxScore: 399,
  },
  {
    id: 'ghost_hunter',
    title: 'Ghost Hunter',
    minScore: 300,
    maxScore: 349,
  },
  {
    id: 'fearless_survivor',
    title: 'Fearless Survivor',
    minScore: 250,
    maxScore: 299,
  },
  {
    id: 'brave_explorer',
    title: 'Brave Explorer',
    minScore: 200,
    maxScore: 249,
  },
  {
    id: 'lucky_survivor',
    title: 'Lucky Survivor',
    minScore: 0,
    maxScore: 199,
  },
];

export function clampScore(score: number, maxScore = 100): number {
  if (!Number.isFinite(score)) {
    return 0;
  }
  return Math.max(0, Math.min(maxScore, Math.round(score)));
}

export function getAchievementForScore(totalScore: number): AchievementBand {
  const clamped = clampScore(totalScore, 400);
  const matched = ACHIEVEMENT_BANDS.find(
    (band) => clamped >= band.minScore && clamped <= band.maxScore,
  );
  return matched ?? ACHIEVEMENT_BANDS[ACHIEVEMENT_BANDS.length - 1];
}
