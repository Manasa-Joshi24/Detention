# Requirements: Level 1 Dynamic Interactive Classroom

## Overview

Transform the static classroom into a cinematic point-and-click escape room with dynamic puzzle generation, camera-based object interactions, and immersive animations.

## Functional Requirements

### 1. Dynamic Puzzle Generation System

**1.1** WHEN a new game session starts THEN the system SHALL generate a deterministic challenge seed.

**1.2** WHEN puzzle generation runs THEN the system SHALL create 10 validated variations for each puzzle type:
- Quadratic equations (distinct positive integer roots, greater root 1-8)
- Encrypted number words (Caesar cipher using smaller root as shift)
- Clock-angle puzzles (valid single-digit answers)
- Numerical sequences (register clue derivation)

**1.3** WHEN a session resumes or refreshes THEN the system SHALL preserve the same puzzle variations using the stored seed.

**1.4** WHEN generating the lock combination THEN the system SHALL randomize the ordering of the four final clues and derive the combination dynamically.

**1.5** WHEN validating puzzles THEN all 10 variations of each type SHALL be mathematically solvable.

### 2. Camera-Based Interactive Environment

**2.1** WHEN the player hovers over an interactive object THEN the system SHALL:
- Highlight the object outline with purple/gold glow
- Display a subtle inspection indicator
- Add gentle pulse animation
- Play contextual hover sound

**2.2** WHEN the player clicks an interactive object THEN the system SHALL:
- Smoothly zoom camera towards the object's position
- Transition to a detailed close-up view
- Animate the object (opening, moving, activating)
- Display the puzzle directly on the object surface

**2.3** WHEN the player activates "Back to Classroom" THEN the system SHALL reverse the camera movement smoothly.

**2.4** WHEN rendering puzzles THEN the system SHALL NOT use generic popups beside the classroom.

### 3. Blackboard Interaction

**3.1** WHEN zooming to blackboard THEN the system SHALL animate the quadratic equation appearing in chalk.

**3.2** WHEN displaying answer fields THEN the system SHALL render them directly on the blackboard with handwritten typography.

**3.3** WHEN submitting answers THEN the system SHALL display feedback on the board with chalk-writing/erasing effects.

### 4. Notebook Interaction

**4.1** WHEN zooming to notebook THEN the system SHALL animate it physically opening.

**4.2** WHEN displaying instructions THEN the system SHALL render them on parchment pages with animated page turning support.

### 5. Bookshelf Interaction

**5.1** WHEN zooming to bookshelf THEN all 8 books SHALL be individually selectable with dynamic numbering.

**5.2** WHEN selecting a book THEN the system SHALL animate: slide out → rotate toward player → open.

**5.3** WHEN displaying puzzle THEN the system SHALL render the encrypted message on the open book and place an interactive Caesar cipher wheel on the opposite page.

**5.4** WHEN successfully decoding THEN the system SHALL reveal the first collectible paper fragment.

### 6. Clock Interaction

**6.1** WHEN zooming to clock THEN the system SHALL use a blank clock face with dynamically positioned SVG hands.

**6.2** WHEN displaying time THEN hands SHALL be frozen at the selected puzzle time.

**6.3** WHEN rendering puzzle THEN question and answer fields SHALL appear on integrated parchment.

**6.4** WHEN inspecting THEN the system SHALL animate mechanical gears and supernatural lighting.

### 7. Register Interaction

**7.1** WHEN zooming to register THEN the system SHALL animate opening and page turning.

**7.2** WHEN displaying sequence THEN numbers SHALL render directly on parchment.

**7.3** WHEN submitting correct answer THEN the system SHALL reveal the second paper fragment.

### 8. Paper Assembly

**8.1** WHEN both fragments are collected THEN the system SHALL display them as draggable objects.

**8.2** WHEN assembling fragments THEN the system SHALL animate magical energy joining them.

**8.3** WHEN assembly completes THEN the system SHALL reveal clue order WITHOUT revealing the final combination.

**8.4** WHEN on mobile/keyboard THEN the system SHALL provide touch and keyboard alternatives to dragging.

### 9. Combination Lock

**9.1** WHEN zooming to drawer THEN the system SHALL display antique lock with 4 rotating digit wheels.

**9.2** WHEN interacting THEN the system SHALL support mouse, touch, and keyboard input.

**9.3** WHEN all prerequisite clues collected THEN the system SHALL accept combination attempts.

**9.4** WHEN incorrect combination THEN the system SHALL animate rejection.

**9.5** WHEN correct combination THEN the system SHALL animate unlocking → drawer opening → glowing key reveal.

**9.6** WHEN collecting key THEN the system SHALL add it to inventory.

### 10. Exit Door

**10.1** WHEN classroom key collected THEN exit door SHALL become interactive.

**10.2** WHEN using key THEN the system SHALL animate: key insertion → turning → unlocking → door opening with light.

**10.3** WHEN door opens THEN the system SHALL create cinematic camera movement through doorway.

**10.4** WHEN escaping THEN the system SHALL trigger server-validated completion and Library unlocking.

### 11. Environmental Animations

**11.1** WHEN classroom loads THEN the system SHALL continuously animate:
- Moving curtains
- Drifting purple fog
- Floating dust particles
- Flickering lamps and candles
- Moving moonlight and branch shadows
- Subtle camera parallax

**11.2** WHEN user enables reduced-motion THEN continuous animations SHALL be minimized or disabled.

### 12. Audio Integration

**12.1** WHEN interactions occur THEN the system SHALL play synchronized sounds:
- Haunted ambience (looping)
- Chalk writing/erasing
- Page turning
- Clock ticking
- Book opening/closing
- Decoder wheel rotation
- Lock clicks
- Drawer opening
- Key collection
- Door unlocking

**12.2** WHEN user mutes audio THEN all sounds SHALL be suppressed.

**12.3** WHEN sounds overlap THEN the system SHALL prevent audio chaos.

### 13. Backend State & Validation

**13.1** WHEN generating puzzles THEN frontend and backend SHALL use identical deterministic algorithms.

**13.2** WHEN validating answers THEN server SHALL verify prerequisites, hint usage, paper assembly, lock attempts, and escape.

**13.3** WHEN storing session THEN system SHALL preserve puzzle seed, investigation journal, and inventory.

**13.4** WHEN calculating score THEN system SHALL prevent duplicate scoring and premature level unlocking.

**13.5** WHEN introducing enhanced classroom THEN system SHALL preserve MVP sessions with versioned configuration.

### 14. Visual Asset Management

**14.1** WHEN rendering objects THEN the system SHALL use assets from `frontend/public/images/classroom/assets/`.

**14.2** WHEN styling UI THEN the system SHALL use references from `frontend/public/images/classroom/references/` as design inspiration only.

**14.3** WHEN assets are combined sprites THEN the system SHALL split them into independent animated objects.

**14.4** WHEN rendering text THEN the system SHALL NEVER embed fixed questions, answers, or scores in artwork.

**14.5** WHEN positioning elements THEN alignment SHALL be maintained across screen sizes.

### 15. Responsive & Accessible

**15.1** WHEN viewport changes THEN layout SHALL adapt for desktop (1440×900) and mobile (390×844).

**15.2** WHEN using keyboard THEN all interactions SHALL be accessible via keyboard navigation.

**15.3** WHEN using touch THEN all hotspots SHALL meet 44px minimum touch target size.

**15.4** WHEN screen reader active THEN all interactive elements SHALL have appropriate ARIA labels.

## Non-Functional Requirements

**NF.1** Build SHALL complete with zero TypeScript errors and zero ESLint errors.

**NF.2** All generated puzzle variations SHALL be verified as solvable before deployment.

**NF.3** Camera transitions SHALL complete within 800ms with smooth easing.

**NF.4** Asset images SHALL maintain transparency and be optimized without noticeable quality loss.

**NF.5** Performance SHALL maintain 60fps during animations on target devices.
