# Level 1 Dynamic Interactive Classroom — Specification

## Status: Ready for Implementation

This spec defines the upgrade from static classroom riddles to an immersive point-and-click escape room experience.

## Documents

- **[requirements.md](./requirements.md)** — 15 functional requirement groups, 5 non-functional requirements
- **[design.md](./design.md)** — Technical architecture, component structure, algorithms, and correctness properties
- **[tasks.md](./tasks.md)** — 42 implementation tasks organized in 8 sequential waves

## Scope

### In Scope
- Dynamic puzzle generation (10 variations × 4 types)
- Camera-based zoom system
- 8 interactive object close-ups (Blackboard, Notebook, Bookshelf, Clock, Register, Paper Assembly, Lock, Door)
- Continuous environmental animations
- Synchronized audio integration
- Enhanced state management
- Responsive desktop/mobile layouts
- Keyboard & touch accessibility

### Out of Scope
- Backend API changes (using frontend deterministic generation)
- New asset creation (using provided artwork)
- Supabase schema changes (preserving existing structure)
- Level 2-4 enhancements

## Key Design Decisions

1. **Deterministic Puzzle Generation:** Seeded PRNG ensures frontend and backend generate identical puzzles
2. **Camera System:** Motion-based scale + opacity transitions (800ms) for smooth zooms
3. **Hotspot Positioning:** Percentage-based absolute positioning for responsive alignment
4. **Asset Strategy:** Use provided assets; split combined sprites with CSS clipping
5. **State Versioning:** `version: 'mvp' | 'enhanced'` preserves existing sessions
6. **Audio Management:** Reuse existing audioService with new classroom event types

## Implementation Waves

| Wave | Focus | Tasks | Estimated Effort |
|---|---|---|---|
| 1 | Puzzle Bank & Generation | 1.1-1.4 | 🟩🟩🟩 High |
| 2 | Camera System Foundation | 2.1-2.4 | 🟩🟩 Medium |
| 3 | Objects Part 1 (Blackboard, Notebook, Clock, Register) | 3.1-3.4 | 🟩🟩🟩 High |
| 4 | Objects Part 2 (Bookshelf, Paper, Lock, Door) | 4.1-4.4 | 🟩🟩🟩 High |
| 5 | Environmental Animations | 5.1-5.2 | 🟩🟩 Medium |
| 6 | Audio Integration | 6.1-6.2 | 🟩 Low |
| 7 | Integration & State Wiring | 7.1-7.4 | 🟩🟩 Medium |
| 8 | Verification & Polish | 8.1-8.7 | 🟩🟩 Medium |

## Available Assets

✅ All assets present in `frontend/public/images/classroom/`:

**Gameplay Assets (`assets/`):**
- `classroom-background.png` (2452 KB)
- `blackboard.png` (2548 KB)
- `bookshelf.png` (2527 KB)
- `book-closed-open.png` (2091 KB)
- `clock-face.png` (2273 KB)
- `attendance-register.png` (2843 KB)
- `torn-parchment.png` (2644 KB)
- `combination-lock.png` (1875 KB)
- `drawer-closed-open.png` (1560 KB)
- `door-and-key.png` (1654 KB)

**Design References (`references/`):**
- `00-classroom-overview.png`
- `01-blackboard.png`
- `02-bookshelf.png`
- `03-clock.png`
- `04-register.png`
- `05-paper-assembly.png`
- `06-combination-lock.png`
- `07-escape.png`

## Success Criteria

- [ ] All 10 puzzle variations per type are verified solvable
- [ ] Camera transitions complete in 800ms with smooth easing
- [ ] All 8 objects have functional close-up interactions
- [ ] Environmental animations run continuously without performance issues
- [ ] Audio plays synchronously with interactions
- [ ] Build completes with zero TypeScript/ESLint errors
- [ ] Desktop (1440×900) and mobile (390×844) layouts render correctly
- [ ] Keyboard navigation works for all interactions
- [ ] E2E flow: new game → solve puzzles → escape to Library
- [ ] Existing MVP sessions continue to work

## Next Steps

Review **[tasks.md](./tasks.md)** and begin implementation with Wave 1 (Puzzle Bank & Generation).

Each task references specific requirements and includes validation criteria.
