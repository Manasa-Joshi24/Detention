# Implementation Plan: Missing CLASSROOM_RIDDLES and CLASSROOM_RIDDLE_BY_ID Exports

## Overview

Four files need additive changes to resolve the build error. All tasks run in
sequence; no existing code is deleted or renamed.

## Tasks

- [ ] 1. Reproduce the build error
  - Run `npm run build` inside `frontend/` and confirm the error
    `Export CLASSROOM_RIDDLES doesn't exist in target module`.
  - _Requirements: bugfix 1.1, 1.2, 1.3_

- [ ] 2. Add `ClassroomRiddleDefinition` to the type system
  - 2.1 In `src/types/classroom.ts`, add the `ClassroomRiddleDefinition`
        interface (fields: `id`, `badgeLabel`, `objectName`, `discoveryFlavor`,
        `question`, `hint`, `canonicalAnswer`) after `ClassroomHintDefinition`.
  - 2.2 In `src/types/index.ts`, add `ClassroomRiddleDefinition` to the
        existing `export type { ... } from './classroom'` block.
  - _Requirements: bugfix 2.4, 2.5_

- [ ] 3. Add `CLASSROOM_RIDDLES` and `CLASSROOM_RIDDLE_BY_ID` to the data module
  - 3.1 In `src/data/classroomRiddles.ts`, add the import for
        `ClassroomRiddleDefinition` from `@/types`.
  - 3.2 Add the `CLASSROOM_RIDDLES` constant (three entries: `blackboard`,
        `notebook`, `textbook`) using existing fixtures (`CLASSROOM_EQUATION`,
        `CLASSROOM_CIPHERTEXT`, `CLASSROOM_PLAINTEXT`, `CLASSROOM_SMALLER_ROOT`,
        `CLASSROOM_GREATER_ROOT`, `CLASSROOM_HINTS`, `CLASSROOM_NOTEBOOK_INSTRUCTION`).
  - 3.3 Add `CLASSROOM_RIDDLE_BY_ID` derived from `CLASSROOM_RIDDLES` via
        `Object.fromEntries`, matching the `CLASSROOM_HINT_BY_ID` pattern.
  - _Requirements: bugfix 2.1, 2.2_

- [ ] 4. Wire new exports through `src/data/index.ts`
  - Add `CLASSROOM_RIDDLES` and `CLASSROOM_RIDDLE_BY_ID` to the
    `'./classroomRiddles'` re-export block.
  - _Requirements: bugfix 2.3_

- [ ] 5. Verify the fix
  - 5.1 Run `npm run build` inside `frontend/` — must complete with zero
        module-resolution errors.
  - 5.2 Run `npx tsc --noEmit` inside `frontend/` — must exit `0`.
  - 5.3 Run `npm run lint` inside `frontend/` — must exit `0`.
  - _Requirements: bugfix 2.6, 3.3, 3.4_

- [ ]* 6. Spot-check preservation of existing exports
  - Confirm that all constants exported before the fix (`CLASSROOM_HINTS`,
    `CLASSROOM_HINT_BY_ID`, `CLASSROOM_BOOKS`, `CLASSROOM_COMBINATION`, etc.)
    remain accessible and unchanged via `@/data`.
  - _Requirements: bugfix 3.1, 3.2_

## Notes

Tasks 2–4 must be completed before running verification in task 5, since the
TypeScript compiler will reject the type import added in 3.1 until 2.1 and 2.2
are in place. Task 6 is optional but recommended before closing the bugfix.
