# Bugfix: Missing CLASSROOM_RIDDLES and CLASSROOM_RIDDLE_BY_ID Exports

## Introduction

`RiddlePanel.tsx` and `ClassroomScene.tsx` import four symbols from `@/data` and
`@/types` that do not exist in the codebase:

- `CLASSROOM_RIDDLES` — an ordered array of riddle definition objects
- `CLASSROOM_RIDDLE_BY_ID` — a lookup map keyed by `ClassroomRiddleId`
- `ClassroomRiddleDefinition` — the TypeScript interface for those objects (missing from `@/types`)

The build fails at module resolution because `src/data/index.ts` re-exports only
the symbols that exist in `classroomRiddles.ts`, which was written around the
current **clue-investigation** model (hints, books, journal entries, evidence) and
never included the `CLASSROOM_RIDDLES` array required by the **riddle panel** UI.
`ClassroomRiddleDefinition` is likewise absent from `src/types/classroom.ts`.

The three riddle hotspots consumed by the panel are `blackboard`, `notebook`, and
`textbook`. Each needs a `ClassroomRiddleDefinition` with the fields the component
renders: `id`, `badgeLabel`, `objectName`, `discoveryFlavor`, `question`, `hint`,
and `canonicalAnswer`.

## Bug Analysis

### Current Behavior (Defect)

The Next.js / Turbopack build fails before any page can render.

1.1 WHEN the build resolves `RiddlePanel.tsx` THEN the system throws
    `Export CLASSROOM_RIDDLES doesn't exist in target module` and aborts.

1.2 WHEN the build resolves `RiddlePanel.tsx` THEN the system throws
    `Export CLASSROOM_RIDDLE_BY_ID doesn't exist in target module` and aborts.

1.3 WHEN TypeScript compiles `RiddlePanel.tsx` or `ClassroomScene.tsx` THEN the
    system reports `Module '"@/types"' has no exported member 'ClassroomRiddleDefinition'`.

### Expected Behavior (Correct)

2.1 WHEN `classroomRiddles.ts` is saved THEN it SHALL export
    `CLASSROOM_RIDDLES` as a `readonly ClassroomRiddleDefinition[]` containing
    exactly three entries with ids `blackboard`, `notebook`, and `textbook`.

2.2 WHEN `classroomRiddles.ts` is saved THEN it SHALL export
    `CLASSROOM_RIDDLE_BY_ID` as a `Record<ClassroomRiddleId, ClassroomRiddleDefinition>`
    derived from `CLASSROOM_RIDDLES`.

2.3 WHEN `src/data/index.ts` is saved THEN it SHALL re-export both
    `CLASSROOM_RIDDLES` and `CLASSROOM_RIDDLE_BY_ID` from `'./classroomRiddles'`.

2.4 WHEN `src/types/classroom.ts` is saved THEN it SHALL define and export
    `ClassroomRiddleDefinition` as an interface with fields: `id: ClassroomRiddleId`,
    `badgeLabel: string`, `objectName: string`, `discoveryFlavor: string`,
    `question: string`, `hint: string`, `canonicalAnswer: string`.

2.5 WHEN `src/types/index.ts` is saved THEN it SHALL re-export
    `ClassroomRiddleDefinition` so the existing import in `RiddlePanel.tsx` resolves.

2.6 WHEN `npm run build` is run after the fix THEN it SHALL complete with zero
    module-resolution errors related to classroom riddle exports.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN any existing export in `classroomRiddles.ts` is read THEN the system
    SHALL CONTINUE TO export it with the same name, type, and value as before the fix.

3.2 WHEN any existing export in `src/types/classroom.ts` is read THEN the system
    SHALL CONTINUE TO export it unchanged (no renames, removals, or type narrowing).

3.3 WHEN `npx tsc --noEmit` is run after the fix THEN the system SHALL CONTINUE TO
    exit `0` with zero type errors across the entire `frontend/` workspace.

3.4 WHEN `npm run lint` is run after the fix THEN the system SHALL CONTINUE TO
    exit `0` with zero lint errors.
