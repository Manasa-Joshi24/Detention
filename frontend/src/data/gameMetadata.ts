import type {
  AchievementBand,
  AvatarId,
  AvatarOption,
  InventoryItemId,
  LevelId,
  LevelMetadata,
  MilestoneDestinationStatus,
  ScreenDestination,
  StoryScene,
} from '@/types';

export const MAX_LEVEL_SCORE = 100;
export const MAX_TOTAL_SCORE = 400;

export const LEVEL_IDS: readonly LevelId[] = [1, 2, 3, 4];

export const INVENTORY_ITEM_LABELS: Record<InventoryItemId, string> = {
  classroom_key: 'Classroom Key',
  library_pass: 'Library Pass',
  security_key: 'Security Key',
};

export const AVATAR_BY_ID: Record<AvatarId, AvatarOption> = {
  leo: { id: 'leo', name: 'Leo Vance', shortName: 'Leo', trait: 'Observant · Sharp Memory', accentHex: '#8385ff', gender: 'male', portraitIndex: 0 },
  maya: { id: 'maya', name: 'Maya Lin', shortName: 'Maya', trait: 'Resourceful · Carries Flashlight', accentHex: '#bd78fc', gender: 'female', portraitIndex: 5 },
  zane: { id: 'zane', name: 'Zane Brooks', shortName: 'Zane', trait: 'Agile · Quick Reflexes', accentHex: '#f0b765', gender: 'male', portraitIndex: 1 },
  aria: { id: 'aria', name: 'Aria Chen', shortName: 'Aria', trait: 'Curious · Keen Listener', accentHex: '#68cf9d', gender: 'female', portraitIndex: 6 },
  elias: { id: 'elias', name: 'Elias Ward', shortName: 'Elias', trait: 'Thoughtful · Solves Puzzles', accentHex: '#9daeff', gender: 'male', portraitIndex: 2 },
  imani: { id: 'imani', name: 'Imani Okafor', shortName: 'Imani', trait: 'Poised · Keeps a Clear Head', accentHex: '#65ded6', gender: 'female', portraitIndex: 7 },
  ravi: { id: 'ravi', name: 'Ravi Shah', shortName: 'Ravi', trait: 'Analytical · Spots Patterns', accentHex: '#eebf7d', gender: 'male', portraitIndex: 3 },
  sofia: { id: 'sofia', name: 'Sofia Alvarez', shortName: 'Sofia', trait: 'Cheerful · Quick Thinker', accentHex: '#ec8fc0', gender: 'female', portraitIndex: 8 },
  noah: { id: 'noah', name: 'Noah Reyes', shortName: 'Noah', trait: 'Daring · Finds Shortcuts', accentHex: '#f0977d', gender: 'male', portraitIndex: 4 },
  freya: { id: 'freya', name: 'Freya Doyle', shortName: 'Freya', trait: 'Imaginative · Reads the Room', accentHex: '#daa8ff', gender: 'female', portraitIndex: 9 },
};

export const AVATAR_OPTIONS: readonly AvatarOption[] = Object.values(AVATAR_BY_ID);

export const STORY_SCENES: readonly StoryScene[] = [
  {
    id: 'scene-1',
    sceneNumber: 1,
    timeLabel: '4:00 PM',
    badge: 'Scene 1 • Dismissal',
    title: 'The Final Bell Rings at 4:00 PM',
    description:
      'The bell rings at Eastervale Academy at 4 PM. Everyone leaves for the day as golden afternoon light fills the hallways, while you stay behind in Room 204 to finish your detention essay.',
    alt: 'School dismissal at 4 PM with golden afternoon light in the hallway',
    backdropKey: 'scene1',
    expectedImagePath: '/images/introduction/scene1.png',
  },
  {
    id: 'scene-2',
    sceneNumber: 2,
    timeLabel: '6:30 PM',
    badge: 'Scene 2 • Twilight',
    title: 'Eyes Heavy, You Drift Off to Sleep',
    description:
      'The quiet classroom hums softly. You accidentally fall asleep inside the classroom—and the janitor locks up the building without noticing you inside.',
    alt: 'Student fast asleep at a wooden desk in an empty classroom at dusk',
    backdropKey: 'scene2',
    expectedImagePath: '/images/introduction/scene3.png',
  },
  {
    id: 'scene-3',
    sceneNumber: 3,
    timeLabel: '12:00 AM',
    badge: 'Scene 3 • Midnight',
    title: 'You Wake Up at Midnight',
    description:
      'A chill sweeps across the desks as the hallway clock strikes midnight. The school is dark, deserted, and locked tight.',
    alt: 'Student waking up at midnight in a dark locked classroom under moonlight',
    backdropKey: 'scene3',
    expectedImagePath: '/images/introduction/scene2.png',
  },
  {
    id: 'scene-4',
    sceneNumber: 4,
    timeLabel: '12:01 AM',
    badge: 'Scene 4 • The Challenge',
    title: 'A Mysterious Message Reveals the Only Way Out',
    description:
      'On the teacher’s desk, a mysterious message reveals that four challenges—Classroom, Library, Corridor, and Science Laboratory—must be completed to unlock the Main Gate and escape.',
    alt: 'A student reads a glowing parchment beneath visions of the four rooms and the school gate',
    backdropKey: 'scene4',
    expectedImagePath: '/images/introduction/scene4.png',
  },
];

export const LEVEL_METADATA_LIST: readonly LevelMetadata[] = [
  {
    id: 1,
    slug: 'classroom',
    name: 'The Classroom',
    shortName: 'Classroom',
    subtitle: 'Room 1 • Midnight Awakening',
    description:
      'Inspect clues scattered around the darkened homeroom, unlock the teacher’s drawer, and claim the Classroom Key.',
    rewardItem: 'classroom_key',
    rewardLabel: INVENTORY_ITEM_LABELS.classroom_key,
    maxScore: MAX_LEVEL_SCORE,
  },
  {
    id: 2,
    slug: 'library',
    name: 'The Library',
    shortName: 'Library',
    subtitle: 'Room 2 • Whispering Bookshelves',
    description:
      'Pass the ghost librarian’s timed memory trial to earn the Library Pass into the locked wing.',
    rewardItem: 'library_pass',
    rewardLabel: INVENTORY_ITEM_LABELS.library_pass,
    maxScore: MAX_LEVEL_SCORE,
  },
  {
    id: 3,
    slug: 'corridor',
    name: 'The Forbidden Corridor',
    shortName: 'Corridor',
    subtitle: 'Room 3 • Silent Shadows',
    description:
      'Slip through the darkened hallway without waking the guardian, recover the Security Key, and reach the lab entrance.',
    rewardItem: 'security_key',
    rewardLabel: INVENTORY_ITEM_LABELS.security_key,
    maxScore: MAX_LEVEL_SCORE,
  },
  {
    id: 4,
    slug: 'laboratory',
    name: 'The Science Laboratory',
    shortName: 'Science Lab',
    subtitle: 'Room 4 • Final Lockdown',
    description:
      'Redirect the security laser beam through the laboratory apparatus to deactivate the main school gate lock.',
    rewardItem: null,
    rewardLabel: 'Main Gate Unlock',
    maxScore: MAX_LEVEL_SCORE,
  },
];

export const LEVEL_METADATA_BY_ID: Record<LevelId, LevelMetadata> = {
  1: LEVEL_METADATA_LIST[0],
  2: LEVEL_METADATA_LIST[1],
  3: LEVEL_METADATA_LIST[2],
  4: LEVEL_METADATA_LIST[3],
};

export const ACHIEVEMENT_BANDS: readonly AchievementBand[] = [
  {
    id: 'midnight-legend',
    title: 'Midnight Legend',
    minScore: 400,
    maxScore: 400,
    description: 'Perfected every room in Eastervale Academy without a single penalty.',
  },
  {
    id: 'master-escape-artist',
    title: 'Master Escape Artist',
    minScore: 350,
    maxScore: 399,
    description: 'Outsmarted almost every trap and riddle under pressure.',
  },
  {
    id: 'ghost-hunter',
    title: 'Ghost Hunter',
    minScore: 300,
    maxScore: 349,
    description: 'Kept a cool head through the haunted halls and trials.',
  },
  {
    id: 'fearless-survivor',
    title: 'Fearless Survivor',
    minScore: 250,
    maxScore: 299,
    description: 'Pushed past setbacks and unlocked the main gate.',
  },
  {
    id: 'brave-explorer',
    title: 'Brave Explorer',
    minScore: 200,
    maxScore: 249,
    description: 'Navigated the midnight lockdown and lived to tell the tale.',
  },
  {
    id: 'lucky-survivor',
    title: 'Lucky Survivor',
    minScore: 0,
    maxScore: 199,
    description: 'Made it out just before the final bell claimed the halls.',
  },
];

export const LEVEL_METADATA_BY_SLUG: Record<LevelMetadata['slug'], LevelMetadata> =
  {
    classroom: LEVEL_METADATA_LIST[0],
    library: LEVEL_METADATA_LIST[1],
    corridor: LEVEL_METADATA_LIST[2],
    laboratory: LEVEL_METADATA_LIST[3],
  };

export const MILESTONE_DESTINATIONS: Record<
  ScreenDestination,
  MilestoneDestinationStatus
> = {
  register: {
    destination: 'register',
    label: 'Start Game',
    ready: true,
    availableInMilestone: 'Milestone 2.2',
    title: 'Player Registration',
    message: 'Register your Eastervale Academy student pass to begin your escape.',
  },
  continue: {
    destination: 'continue',
    label: 'Continue Game',
    ready: true,
    availableInMilestone: 'Milestone 2.2',
    title: 'No Saved Session Yet',
    message:
      'No active progress is stored locally yet. Start a new adventure to register your student pass and unlock Eastervale Academy.',
  },
  leaderboard: {
    destination: 'leaderboard',
    label: 'Leaderboard',
    ready: true,
    availableInMilestone: 'Milestone 2.7',
    title: 'The Midnight Hall of Fame',
    message:
      'View top local escapes recorded on this browser.',
  },
  'how-to-play': {
    destination: 'how-to-play',
    label: 'How to Play',
    ready: true,
    availableInMilestone: 'Milestone 2.7',
    title: 'How to Escape',
    message:
      'Explore four connected rooms—Classroom, Library, Forbidden Corridor, and Science Lab. Collect clues, solve puzzles to earn up to 100 points per room, and unlock the main school gate before midnight claims the halls.',
  },
};

export const MISSING_MILESTONE_2_2_IMAGE_ASSETS = [
  '/images/classroom-moonlight.webp',
  '/images/school-floorplan.webp',
] as const;
