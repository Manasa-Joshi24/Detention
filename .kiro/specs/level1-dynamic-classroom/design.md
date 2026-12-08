# Design: Level 1 Dynamic Interactive Classroom

## Overview

Upgrade classroom from static riddle panels to an immersive point-and-click experience with dynamic puzzles, camera-based interactions, and cinematic animations.

## Architecture

### Module Structure

```
frontend/src/
├── data/
│   ├── puzzleBank.ts          # 10 variations × 4 puzzle types
│   └── classroomAssets.ts     # Asset path constants
├── engine/
│   ├── puzzleGenerator.ts     # Deterministic puzzle selection
│   └── classroomCamera.ts     # Camera zoom/transition logic
├── features/classroom/
│   ├── ClassroomStage.tsx     # Main interactive environment
│   ├── CameraView.tsx         # Camera state & transitions
│   ├── InteractiveHotspot.tsx # Hover & click handlers
│   ├── objects/
│   │   ├── Blackboard.tsx
│   │   ├── Notebook.tsx
│   │   ├── Bookshelf.tsx
│   │   ├── Clock.tsx
│   │   ├── Register.tsx
│   │   ├── PaperAssembly.tsx
│   │   ├── CombinationLock.tsx
│   │   └── ExitDoor.tsx
│   └── animations/
│       ├── EnvironmentalEffects.tsx
│       ├── ChalkWriting.tsx
│       └── CameraTransition.tsx
└── types/
    └── puzzles.ts             # Puzzle variation types
```

## 1. Dynamic Puzzle Generation

### Puzzle Bank Structure

```typescript
interface PuzzleVariation {
  id: number; // 0-9
  // Type-specific fields
}

interface QuadraticPuzzle extends PuzzleVariation {
  equation: string;        // "x² − 8x + 15 = 0"
  smallerRoot: number;     // 1-7
  greaterRoot: number;     // 2-8, > smallerRoot
  solution: string;        // "3 and 5"
}

interface CaesarPuzzle extends PuzzleVariation {
  shift: number;           // From quadratic smallerRoot
  ciphertext: string;      // "VLA"
  plaintext: string;       // "SIX"
  numberWord: number;      // 6
}

interface ClockPuzzle extends PuzzleVariation {
  hour: number;            // 1-12
  minute: number;          // 0-59
  smallerAngle: number;    // degrees
  digit: number;           // 0-9 (angle / 15)
}

interface SequencePuzzle extends PuzzleVariation {
  sequence: number[];      // [2, 6, 12, 20]
  missing: number;         // 30
  digit: number;           // tens place: 3
}

interface GeneratedPuzzleSet {
  seed: string;
  quadratic: QuadraticPuzzle;
  caesar: CaesarPuzzle;
  clock: ClockPuzzle;
  sequence: SequencePuzzle;
  clueOrder: [number, number, number, number]; // Randomized [0,1,2,3]
  combination: string;     // "7635"
}
```

### Generation Algorithm

```typescript
function generatePuzzleSet(seed: string): GeneratedPuzzleSet {
  const rng = seededRandom(seed);
  
  // Select indices 0-9 for each type
  const quadIdx = Math.floor(rng() * 10);
  const clockIdx = Math.floor(rng() * 10);
  const seqIdx = Math.floor(rng() * 10);
  
  const quadratic = QUADRATIC_BANK[quadIdx];
  const caesar: CaesarPuzzle = {
    ...CAESAR_BANK[quadIdx], // Uses quadratic roots
    shift: quadratic.smallerRoot
  };
  const clock = CLOCK_BANK[clockIdx];
  const sequence = SEQUENCE_BANK[seqIdx];
  
  // Derive combination
  const digits = [
    clock.digit,
    caesar.numberWord % 10,
    sequence.digit,
    quadratic.smallerRoot + quadratic.greaterRoot
  ];
  
  // Randomize clue order
  const clueOrder = shuffleArray([0, 1, 2, 3], rng) as [number, number, number, number];
  const combination = clueOrder.map(i => digits[i]).join('');
  
  return { seed, quadratic, caesar, clock, sequence, clueOrder, combination };
}
```

**Validates: Requirements 1.1-1.5, 13.1**

## 2. Camera System

### Camera States

```typescript
type CameraState = 
  | { view: 'classroom'; object: null }
  | { view: 'zoomed'; object: ClassroomObjectId };

type ClassroomObjectId =
  | 'blackboard' | 'notebook' | 'bookshelf' | 'clock'
  | 'register' | 'drawer' | 'door';

interface CameraTransition {
  from: CameraState;
  to: CameraState;
  duration: 800; // ms
  easing: 'easeInOutCubic';
}
```

### Hotspot Positioning

Hotspots are absolutely positioned over the classroom background using percentages for responsiveness:

```typescript
const HOTSPOT_POSITIONS: Record<ClassroomObjectId, {
  left: string; top: string; width: string; height: string;
}> = {
  blackboard: { left: '20%', top: '15%', width: '35%', height: '25%' },
  notebook: { left: '12%', top: '58%', width: '14%', height: '12%' },
  bookshelf: { left: '65%', top: '20%', width: '25%', height: '45%' },
  clock: { left: '5%', top: '10%', width: '10%', height: '10%' },
  register: { left: '40%', top: '65%', width: '15%', height: '10%' },
  drawer: { left: '70%', top: '70%', width: '20%', height: '15%' },
  door: { left: '50%', top: '5%', width: '15%', height: '30%' },
};
```

### Transition Implementation

Use Motion's `AnimatePresence` and `motion.div` with scale + opacity:

```tsx
<motion.div
  key={cameraState.view}
  initial={{ scale: 0.95, opacity: 0 }}
  animate={{ scale: 1, opacity: 1 }}
  exit={{ scale: 1.05, opacity: 0 }}
  transition={{ duration: 0.8, ease: [0.42, 0, 0.58, 1] }}
>
  {cameraState.view === 'classroom' ? (
    <ClassroomOverview />
  ) : (
    <ObjectCloseup object={cameraState.object} />
  )}
</motion.div>
```

**Validates: Requirements 2.1-2.4, NF.3**

## 3. Object-Specific Components

### Blackboard

```tsx
<BlackboardCloseup puzzle={generatedPuzzles.quadratic}>
  <ChalkText equation={puzzle.equation} animate />
  <AnswerFields
    labels={["Smaller root:", "Greater root:"]}
    onSubmit={handleSubmit}
  />
  <ChalkFeedback message={feedback} />
</BlackboardCloseup>
```

**Validates: Requirements 3.1-3.3**

### Bookshelf

```tsx
<BookshelfCloseup>
  {[1,2,3,4,5,6,7,8].map(num => (
    <Book
      key={num}
      number={num}
      selected={num === selectedBook}
      onClick={() => selectBook(num)}
    />
  ))}
  <AnimatePresence>
    {openBook && (
      <OpenBook
        leftPage={<CipherMessage text={puzzle.ciphertext} />}
        rightPage={<CaesarWheel shift={puzzle.shift} onDecode={handleDecode} />}
      />
    )}
  </AnimatePresence>
</BookshelfCloseup>
```

**Validates: Requirements 5.1-5.4**

### Clock

```tsx
<ClockCloseup>
  <svg viewBox="0 0 200 200">
    <image href="/images/classroom/assets/clock-face.png" />
    <ClockHand type="hour" angle={hourAngle} />
    <ClockHand type="minute" angle={minuteAngle} />
  </svg>
  <Parchment>
    <Question>{puzzle.question}</Question>
    <AnswerInput onSubmit={handleSubmit} />
  </Parchment>
</ClockCloseup>
```

**Validates: Requirements 6.1-6.4**

### Paper Assembly

```tsx
<PaperAssembly>
  <DraggableFragment
    id="book"
    content={instructions[clueOrder[0]]}
    position={fragment1Position}
    onDragEnd={handleDrag}
  />
  <DraggableFragment
    id="register"
    content={instructions[clueOrder[1]]}
    position={fragment2Position}
    onDragEnd={handleDrag}
  />
  {assembled && (
    <AssembledNote clueOrder={clueOrder} />
  )}
</PaperAssembly>
```

**Validates: Requirements 8.1-8.4**

### Combination Lock

```tsx
<CombinationLockCloseup>
  <LockImage src="/images/classroom/assets/combination-lock.png" />
  {[0,1,2,3].map(pos => (
    <DigitWheel
      key={pos}
      position={pos}
      value={digits[pos]}
      onChange={v => updateDigit(pos, v)}
    />
  ))}
  <SubmitButton onClick={attemptUnlock} disabled={!allCluesFound} />
</CombinationLockCloseup>
```

**Validates: Requirements 9.1-9.6**

## 4. Environmental Animations

### Continuous Effects

```tsx
<ClassroomEnvironment>
  <motion.div
    className="curtains"
    animate={{ x: [0, 2, 0] }}
    transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
  />
  <Particles
    count={20}
    className="dust"
    animation="float-drift"
  />
  <motion.div
    className="fog"
    animate={{ opacity: [0.3, 0.5, 0.3] }}
    transition={{ duration: 8, repeat: Infinity }}
  />
  <Candles flicker />
</ClassroomEnvironment>
```

**Validates: Requirements 11.1-11.2**

## 5. Audio Integration

### Sound Events

```typescript
const CLASSROOM_SOUNDS = {
  ambience: '/audio/classroom-ambience.mp3',
  hover: '/audio/sfx-hover.mp3',
  click: '/audio/sfx-click.mp3',
  chalk: '/audio/sfx-chalk.mp3',
  page: '/audio/sfx-page.mp3',
  clock: '/audio/sfx-clock-tick.mp3',
  book: '/audio/sfx-book.mp3',
  wheel: '/audio/sfx-wheel.mp3',
  lock: '/audio/sfx-lock-click.mp3',
  drawer: '/audio/sfx-drawer.mp3',
  key: '/audio/sfx-key-collect.mp3',
  unlock: '/audio/sfx-unlock.mp3',
};

function playSound(event: keyof typeof CLASSROOM_SOUNDS) {
  if (!audioService.isMuted()) {
    audioService.playSfx(event);
  }
}
```

**Validates: Requirements 12.1-12.3**

## 6. State Management

### Enhanced Classroom State

```typescript
interface EnhancedClassroomState extends ClassroomState {
  version: 'enhanced';
  puzzleSeed: string;
  generatedPuzzles: GeneratedPuzzleSet;
  cameraState: CameraState;
  selectedBook: number | null;
  fragments: {
    book: boolean;
    register: boolean;
    assembled: boolean;
  };
  lockDigits: [number, number, number, number];
}
```

### Zustand Store Extension

```typescript
interface GameStore {
  classroom: EnhancedClassroomState;
  generateClassroomPuzzles: (seed: string) => void;
  zoomToObject: (object: ClassroomObjectId) => void;
  returnToClassroom: () => void;
  // ... existing actions
}
```

**Validates: Requirements 13.2-13.5**

## 7. Asset Management

### Asset Constants

```typescript
export const CLASSROOM_ASSETS = {
  background: '/images/classroom/assets/classroom-background.png',
  blackboard: '/images/classroom/assets/blackboard.png',
  bookshelf: '/images/classroom/assets/bookshelf.png',
  bookClosedOpen: '/images/classroom/assets/book-closed-open.png',
  clockFace: '/images/classroom/assets/clock-face.png',
  register: '/images/classroom/assets/attendance-register.png',
  parchment: '/images/classroom/assets/torn-parchment.png',
  lock: '/images/classroom/assets/combination-lock.png',
  drawer: '/images/classroom/assets/drawer-closed-open.png',
  doorKey: '/images/classroom/assets/door-and-key.png',
} as const;
```

### Sprite Splitting

Combined sprites (book-closed-open.png, drawer-closed-open.png, door-and-key.png) will be rendered as single images with CSS clipping or multiple positioned renders.

**Validates: Requirements 14.1-14.5**

## 8. Testing Strategy

| Test Type | Coverage |
|---|---|
| Unit | Puzzle generation (all 10 variations solvable) |
| Unit | Caesar cipher encoding/decoding |
| Unit | Clock angle calculations |
| Unit | Sequence pattern validation |
| Integration | Camera transitions complete |
| Integration | Object interactions trigger correct state |
| E2E | Full escape flow with dynamic puzzles |
| Visual | Asset rendering at desktop/mobile viewports |

**Validates: Requirements NF.1-NF.5**

## Correctness Properties

### Property 1: Puzzle Determinism

For any given seed `s`, `generatePuzzleSet(s)` produces identical puzzles across calls, frontend and backend.

**Validates: Requirements 1.3, 13.1**

### Property 2: Combination Derivability

For any `GeneratedPuzzleSet`, the combination can be derived from solved puzzle digits using `clueOrder` mapping.

**Validates: Requirements 1.4**

### Property 3: Camera Reversibility

For any `zoomToObject(x)` call, `returnToClassroom()` restores the classroom overview state.

**Validates: Requirements 2.3**

## Glossary

| Term | Definition |
|---|---|
| Challenge seed | Server-generated deterministic string identifying a unique puzzle set |
| Puzzle bank | Pre-validated collection of 10 variations per puzzle type |
| Camera state | Current view mode (classroom overview vs zoomed object) |
| Hotspot | Interactive region overlaying a classroom object |
| Close-up | Zoomed view rendering a single object with its puzzle |
| Clue order | Randomized mapping [0,1,2,3] determining lock combination digit positions |
