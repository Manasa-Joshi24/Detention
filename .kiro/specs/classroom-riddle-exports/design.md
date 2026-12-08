# Design: Missing CLASSROOM_RIDDLES and CLASSROOM_RIDDLE_BY_ID Exports

## Overview

The build fails because two data constants and one TypeScript interface that
`RiddlePanel.tsx` and `ClassroomScene.tsx` import were never created. The fix
is purely additive: define the missing type, populate the missing data, and wire
them through the existing barrel exports. No existing code is altered or removed.

## Bug Details

`RiddlePanel.tsx` imports `CLASSROOM_RIDDLES`, `CLASSROOM_RIDDLE_BY_ID`, and the
type `ClassroomRiddleDefinition`. `ClassroomScene.tsx` also imports
`CLASSROOM_RIDDLE_BY_ID`. None of these symbols exist:

- `classroomRiddles.ts` was rewritten around the investigation model (hints, books,
  journal entries, evidence) and never received the riddle-panel symbols.
- `classroom.ts` has no `ClassroomRiddleDefinition` interface.
- Neither barrel export (`src/data/index.ts`, `src/types/index.ts`) re-exports them.

Turbopack statically analyses all exports and fails the build before any page loads.

## Hypothesized Root Cause

When the classroom was refactored from a "3 named riddles" model to the current
"clue-investigation" model, `classroomRiddles.ts` was rewritten. `RiddlePanel` was
not updated to match, so it still references the old model's exports which were
never ported forward.

## Expected Behavior

`RiddlePanel` and `ClassroomScene` resolve all imports at build time:

- `ClassroomRiddleDefinition` is a typed interface in `@/types`.
- `CLASSROOM_RIDDLES` is an exported `readonly ClassroomRiddleDefinition[]` with
  three entries (`blackboard`, `notebook`, `textbook`) from `@/data`.
- `CLASSROOM_RIDDLE_BY_ID` is an exported `Record<ClassroomRiddleId, ClassroomRiddleDefinition>`
  from `@/data`.
- `npm run build` completes with zero module-resolution errors.

## Fix Implementation

Four files require changes.

### 1. `src/types/classroom.ts` — add `ClassroomRiddleDefinition`

Add after the existing `ClassroomHintDefinition` interface:

```typescript
export interface ClassroomRiddleDefinition {
  id: ClassroomRiddleId;
  badgeLabel: string;      // Short badge text shown on the panel header
  objectName: string;      // Panel h2 heading (e.g. "The Blackboard")
  discoveryFlavor: string; // Atmospheric intro sentence
  question: string;        // Riddle question shown in blockquote
  hint: string;            // Hint text revealed on request
  canonicalAnswer: string; // Display-friendly correct answer for the solved badge
}
```

### 2. `src/types/index.ts` — re-export `ClassroomRiddleDefinition`

Add `ClassroomRiddleDefinition` to the existing `'./classroom'` re-export block.

### 3. `src/data/classroomRiddles.ts` — add data constants

Add at the end of the file, after `CLASSROOM_HINT_BY_ID`:

```typescript
export const CLASSROOM_RIDDLES: readonly ClassroomRiddleDefinition[] = [
  {
    id: 'blackboard',
    badgeLabel: 'Blackboard Riddle',
    objectName: 'The Blackboard',
    discoveryFlavor:
      'A quadratic equation is chalked in white against the slate — someone left it unsolved.',
    question: `Solve ${CLASSROOM_EQUATION}. What are the two roots?`,
    hint: CLASSROOM_HINTS.find((h) => h.id === 'blackboard')!.text,
    canonicalAnswer: `${CLASSROOM_SMALLER_ROOT} and ${CLASSROOM_GREATER_ROOT}`,
  },
  {
    id: 'notebook',
    badgeLabel: 'Notebook Riddle',
    objectName: 'The Student Notebook',
    discoveryFlavor:
      'A torn note directs you to book number five and a cipher that walks backwards through the alphabet.',
    question: CLASSROOM_NOTEBOOK_INSTRUCTION,
    hint: CLASSROOM_HINTS.find((h) => h.id === 'notebook')!.text,
    canonicalAnswer: CLASSROOM_PLAINTEXT,
  },
  {
    id: 'textbook',
    badgeLabel: 'Textbook Riddle',
    objectName: 'The Textbook',
    discoveryFlavor:
      'A ciphered scrap is tucked between the endpapers of book five.',
    question: `The ciphertext reads "${CLASSROOM_CIPHERTEXT}". Move each letter backwards by ${CLASSROOM_SMALLER_ROOT} positions. What word appears?`,
    hint: CLASSROOM_HINTS.find((h) => h.id === 'bookshelf')!.text,
    canonicalAnswer: CLASSROOM_PLAINTEXT,
  },
];

export const CLASSROOM_RIDDLE_BY_ID: Record<
  ClassroomRiddleId,
  ClassroomRiddleDefinition
> = Object.fromEntries(
  CLASSROOM_RIDDLES.map((r) => [r.id, r]),
) as Record<ClassroomRiddleId, ClassroomRiddleDefinition>;
```

This matches the existing `CLASSROOM_HINT_BY_ID` pattern. All string values are
derived from already-validated fixtures so the puzzle logic remains unchanged.

### 4. `src/data/index.ts` — re-export new constants

Add `CLASSROOM_RIDDLES` and `CLASSROOM_RIDDLE_BY_ID` to the existing
`'./classroomRiddles'` re-export block.

## Architecture

No architectural changes. The fix adds leaf-level data to existing modules; the
import chain (`classroomRiddles.ts → data/index.ts → @/data`) already works for
all other classroom exports.

```mermaid
graph LR
  A[RiddlePanel.tsx] -->|imports| B[@/data]
  C[ClassroomScene.tsx] -->|imports| B
  B -->|re-exports| D[data/classroomRiddles.ts]
  D -->|CLASSROOM_RIDDLE_BY_ID\nCLASSROOM_RIDDLES| B
  E[RiddlePanel.tsx] -->|imports type| F[@/types]
  F -->|re-exports| G[types/classroom.ts]
  G -->|ClassroomRiddleDefinition| F
```

## Error Handling

No runtime error handling needed. The fix is compile-time only. The
`CLASSROOM_RIDDLE_BY_ID` lookup is guarded by `isRiddleHotspot()` in
`RiddlePanel`, which already narrows the active hotspot to the three valid riddle
ids before the lookup runs.

## Testing Strategy

Property-based testing does not apply here (static constant addition, no
algorithmic logic). The appropriate checks are:

| Check | Command | Pass Condition |
|---|---|---|
| Exploration (reproduce bug) | `npm run build` before fix | Build error on missing exports |
| Fix smoke test | `npm run build` after fix | Zero module-resolution errors |
| Type correctness | `npx tsc --noEmit` | Exit `0`, zero type errors |
| Lint | `npm run lint` | Exit `0`, zero lint errors |
| Preservation | Inspect exported values | All pre-existing exports unchanged |

## Correctness Properties

### Property 1: CLASSROOM_RIDDLE_BY_ID is a lossless index of CLASSROOM_RIDDLES

For every entry `r` in `CLASSROOM_RIDDLES`, `CLASSROOM_RIDDLE_BY_ID[r.id]` is
strictly equal to `r`. No entry is dropped and no extra key is added. This holds
because the map is built with `Object.fromEntries(CLASSROOM_RIDDLES.map(...))`,
the same pattern used for `CLASSROOM_HINT_BY_ID`.

**Validates: Requirements 2.1, 2.2**

## Glossary

| Term | Definition |
|---|---|
| `ClassroomRiddleDefinition` | TypeScript interface describing one of the three riddle-hotspot objects rendered by `RiddlePanel` |
| `CLASSROOM_RIDDLES` | Ordered array of all three `ClassroomRiddleDefinition` entries |
| `CLASSROOM_RIDDLE_BY_ID` | Record keyed by `ClassroomRiddleId` for O(1) lookup from a hotspot id |
| Clue-investigation model | The current classroom design: six discoverable hotspots, evidence accumulation, four-digit lock |
| Riddle panel model | The legacy UI concept of three named "riddle" hotspots (`blackboard`, `notebook`, `textbook`) still used by `RiddlePanel.tsx` |
