// Sentence starts as a fraction of each file's measured duration. This keeps
// the cues aligned when a recording's encoded duration differs by browser.
export const STORY_SENTENCE_START_PROGRESS = [
  [0, 0.28],
  [0, 0.2],
  [0, 0.56],
  [0],
] as const;
