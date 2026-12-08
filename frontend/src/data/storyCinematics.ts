export const STORY_CHAPTERS = [
  'The Final Bell',
  'Drifting Off to Sleep',
  'Midnight Awakening',
  'The Mysterious Message',
] as const;

// Positions in the source illustration, with the cues shared by lighting and audio.
export const STORY_ROOM_POSITIONS = [
  { name: 'Classroom', x: 26.4, y: 25 },
  { name: 'Library', x: 41.6, y: 20.8 },
  { name: 'Corridor', x: 58.4, y: 20.8 },
  { name: 'Science Laboratory', x: 72.5, y: 22.5 },
] as const;

export const STORY_ROOM_REVEAL_TIMES = [1.05, 1.68, 2.31, 2.94] as const;
