# Implementation Plan: Level 1 Dynamic Interactive Classroom

## Overview

Systematic implementation in 8 waves: puzzle generation → camera system → object interactions → animations → audio → integration → verification.

## Tasks

### Wave 1: Puzzle Bank & Generation

- [ ] 1.1 Create puzzle bank data structure
  - Create `frontend/src/data/puzzleBank.ts`
  - Define 10 `QuadraticPuzzle` variations (roots 1-8, distinct, solvable)
  - Define 10 `CaesarPuzzle` variations (shifts 1-7, valid number words)
  - Define 10 `ClockPuzzle` variations (angles divisible by 15, digits 0-9)
  - Define 10 `SequencePuzzle` variations (valid patterns, tens-digit extraction)
  - _Requirements: 1.2, NF.2_

- [ ] 1.2 Implement puzzle generator engine
  - Create `frontend/src/engine/puzzleGenerator.ts`
  - Implement `seededRandom(seed: string)` using deterministic PRNG
  - Implement `generatePuzzleSet(seed: string): GeneratedPuzzleSet`
  - Implement `deriveCombination(puzzles, clueOrder): string`
  - Add unit tests verifying determinism and correctness
  - _Requirements: 1.1, 1.3, 1.4, 13.1_

- [ ] 1.3 Add puzzle types to type system
  - Create `frontend/src/types/puzzles.ts`
  - Define `QuadraticPuzzle`, `CaesarPuzzle`, `ClockPuzzle`, `SequencePuzzle` interfaces
  - Define `GeneratedPuzzleSet` interface
  - Export types from `frontend/src/types/index.ts`
  - _Requirements: 1.2_

- [ ] 1.4 Extend classroom state for enhanced mode
  - Update `ClassroomState` in `frontend/src/types/classroom.ts`
  - Add `version: 'mvp' | 'enhanced'` discriminator
  - Add `puzzleSeed?: string`, `generatedPuzzles?: GeneratedPuzzleSet`
  - Update store actions in `frontend/src/stores/useGameStore.ts`
  - _Requirements: 13.5_

### Wave 2: Camera System Foundation

- [ ] 2.1 Create camera state management
  - Create `frontend/src/engine/classroomCamera.ts`
  - Define `CameraState` type and `ClassroomObjectId` enum
  - Implement `zoomToObject`, `returnToClassroom` reducers
  - Add camera state to `EnhancedClassroomState`
  - _Requirements: 2.2, 2.3_

- [ ] 2.2 Build camera transition component
  - Create `frontend/src/features/classroom/animations/CameraTransition.tsx`
  - Implement Motion-based scale + opacity transitions (800ms, easeInOutCubic)
  - Support `prefers-reduced-motion` media query
  - _Requirements: 2.2, 11.2, NF.3_

- [ ] 2.3 Create interactive hotspot component
  - Create `frontend/src/features/classroom/InteractiveHotspot.tsx`
  - Implement hover states (purple/gold glow, pulse animation)
  - Implement click handler triggering camera zoom
  - Add hover sound playback
  - Position hotspots over classroom background using `HOTSPOT_POSITIONS`
  - _Requirements: 2.1, 2.2_

- [ ] 2.4 Build classroom stage container
  - Create `frontend/src/features/classroom/ClassroomStage.tsx`
  - Render classroom background image
  - Overlay all interactive hotspots
  - Integrate `CameraTransition` for view switching
  - Add "Back to Classroom" button (only visible when zoomed)
  - _Requirements: 2.1, 2.3_

### Wave 3: Object Close-Up Components (Part 1)

- [ ] 3.1 Implement Blackboard component
  - Create `frontend/src/features/classroom/objects/Blackboard.tsx`
  - Render blackboard asset as background
  - Implement `ChalkText` component with write-in animation
  - Render two answer input fields with handwritten font
  - Display feedback with chalk-writing/erasing effects
  - Wire to `submitClassroomAnswerAction`
  - _Requirements: 3.1, 3.2, 3.3_

- [ ] 3.2 Implement Notebook component
  - Create `frontend/src/features/classroom/objects/Notebook.tsx`
  - Animate notebook opening (scale + rotate transform)
  - Render instruction text on parchment pages
  - Add page-turn animation (optional visual flourish)
  - _Requirements: 4.1, 4.2_

- [ ] 3.3 Implement Clock component
  - Create `frontend/src/features/classroom/objects/Clock.tsx`
  - Render clock face asset
  - Calculate SVG hand angles from `puzzle.hour` and `puzzle.minute`
  - Render frozen clock hands
  - Display question and answer field on parchment overlay
  - Add gear animation (CSS keyframes)
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [ ] 3.4 Implement Register component
  - Create `frontend/src/features/classroom/objects/Register.tsx`
  - Animate register opening
  - Render sequence numbers on parchment pages
  - Provide input field for missing number
  - Reveal second paper fragment on correct answer
  - _Requirements: 7.1, 7.2, 7.3_

### Wave 4: Object Close-Up Components (Part 2)

- [ ] 4.1 Implement Bookshelf component
  - Create `frontend/src/features/classroom/objects/Bookshelf.tsx`
  - Render 8 individually clickable books with dynamic numbers
  - Animate selected book: slide out → rotate → open
  - Render cipher message on left page
  - Render interactive Caesar wheel on right page
  - Handle decode submission
  - Reveal first paper fragment on success
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [ ] 4.2 Implement Paper Assembly component
  - Create `frontend/src/features/classroom/objects/PaperAssembly.tsx`
  - Render two draggable paper fragments (react-use-gesture or native drag API)
  - Detect proximity and snap together when close
  - Animate magical energy effect on assembly
  - Reveal clue order instructions
  - Provide keyboard alternative (arrow keys + Enter)
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [ ] 4.3 Implement Combination Lock component
  - Create `frontend/src/features/classroom/objects/CombinationLock.tsx`
  - Render lock asset
  - Overlay 4 digit wheels (0-9, rotating with mouse drag or keyboard arrows)
  - Disable submit until all clues collected
  - Animate incorrect attempts (shake)
  - Animate correct unlock: lock opens → drawer slides → key glows
  - Add key to inventory on collection
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [ ] 4.4 Implement Exit Door component
  - Create `frontend/src/features/classroom/objects/ExitDoor.tsx`
  - Check inventory for classroom key
  - Animate key insertion, turning, unlocking
  - Animate door opening with light emanating
  - Trigger cinematic exit camera movement
  - Call `unlockClassroomDoorAction` and proceed to Library
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

### Wave 5: Environmental Animations

- [ ] 5.1 Create environmental effects component
  - Create `frontend/src/features/classroom/animations/EnvironmentalEffects.tsx`
  - Implement moving curtains (horizontal sway)
  - Implement drifting fog (opacity pulse + slow translate)
  - Implement floating dust particles (random float paths)
  - Implement flickering candles (opacity flicker)
  - Implement moving shadows (SVG gradient animation or CSS)
  - Add subtle camera parallax (mouse movement → slight background shift)
  - Respect `prefers-reduced-motion`
  - _Requirements: 11.1, 11.2_

- [ ] 5.2 Add magical discovery effects
  - Implement glow pulse for collectible items (key, fragments)
  - Implement sparkle effect on successful puzzle solve
  - Integrate into object components
  - _Requirements: 11.1_

### Wave 6: Audio Integration

- [ ] 6.1 Add classroom-specific audio assets
  - Verify/add missing sounds to `frontend/public/audio/`
  - Update `audioService` sound registry with classroom events
  - _Requirements: 12.1_

- [ ] 6.2 Wire audio to interactions
  - Add hover sounds to `InteractiveHotspot`
  - Add click sounds to object selection
  - Add chalk sounds to `Blackboard`
  - Add page-turn sounds to `Notebook` and `Register`
  - Add clock-tick loop to `Clock`
  - Add book-open sound to `Bookshelf`
  - Add wheel-rotation sound to Caesar decoder
  - Add lock-click sounds to `CombinationLock`
  - Add drawer-open sound on unlock
  - Add key-collect sound
  - Add door-unlock sound to `ExitDoor`
  - Start ambience loop on classroom entry
  - _Requirements: 12.1, 12.2, 12.3_

### Wave 7: Integration & State Wiring

- [ ] 7.1 Wire puzzle generation to session start
  - Generate seed in `startNewSession` action
  - Call `generatePuzzleSet(seed)` and store in state
  - Persist seed in localStorage
  - Restore puzzles on session resume
  - _Requirements: 1.1, 1.3, 13.3_

- [ ] 7.2 Replace MVP ClassroomScene with enhanced version
  - Update `frontend/src/features/classroom/ClassroomScene.tsx`
  - Check `classroom.version` and conditionally render `ClassroomStage` vs legacy
  - Preserve MVP rendering for existing sessions
  - _Requirements: 13.5_

- [ ] 7.3 Update classroom page route
  - Verify `frontend/src/app/game/classroom/page.tsx` loads enhanced scene
  - Ensure HUD and progress indicators remain functional
  - _Requirements: 2.4, 14.5_

- [ ] 7.4 Add asset path constants
  - Create `frontend/src/data/classroomAssets.ts`
  - Export `CLASSROOM_ASSETS` object with all asset paths
  - Use constants in all object components
  - _Requirements: 14.1_

### Wave 8: Verification & Polish

- [ ] 8.1 Verify all puzzle variations are solvable
  - Write test script verifying each bank entry
  - Manually solve one puzzle from each variation
  - _Requirements: NF.2_

- [ ] 8.2 Test camera transitions
  - Verify 800ms duration
  - Verify smooth easing
  - Verify reduced-motion support
  - _Requirements: NF.3_

- [ ] 8.3 Test responsive layouts
  - Verify desktop (1440×900) rendering
  - Verify mobile (390×844) rendering
  - Verify hotspot alignment at intermediate sizes
  - _Requirements: 15.1_

- [ ] 8.4 Test keyboard accessibility
  - Tab through all interactive elements
  - Verify Enter/Space trigger actions
  - Verify arrow keys work for digit wheels
  - _Requirements: 15.2_

- [ ] 8.5 Test touch interactions
  - Verify 44px touch targets
  - Test drag gestures on paper assembly
  - Test wheel rotation with touch
  - _Requirements: 15.3_

- [ ] 8.6 Run build verification
  - `npm run build` — must complete with zero errors
  - `npx tsc --noEmit` — must pass
  - `npm run lint` — must have zero new errors
  - _Requirements: NF.1_

- [ ] 8.7 Manual E2E test
  - Start new game → generate puzzles
  - Solve all 4 puzzles in order
  - Collect fragments → assemble
  - Open lock → collect key
  - Unlock door → escape to Library
  - Verify score calculation
  - _Requirements: 10.4, 13.2, 13.4_

## Notes

- Waves 1-2 establish core infrastructure (puzzles + camera)
- Waves 3-4 build all 8 interactive objects
- Wave 5 adds continuous animations
- Wave 6 integrates audio
- Wave 7 wires everything to game state
- Wave 8 verifies quality and correctness

Each wave should be completed and tested before proceeding to the next.

Asset optimization (image compression, sprite splitting) should be done as needed during implementation, not as a separate phase.
