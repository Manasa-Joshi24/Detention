# Cinematic Victory Screen - Browser Testing Guide

## Dev Server
**URL:** http://localhost:3000

## Quick Test Flow

### 1. Classroom Victory (Level 1 → Library Background)
```
1. Navigate to: http://localhost:3000/register
2. Enter player name → Submit
3. Navigate to: http://localhost:3000/game/classroom
4. Solve classroom puzzles:
   - Inspect blackboard, notebook, textbook for clues
   - Answer 3 riddles (or use hints)
   - Unlock drawer → Collect classroom key
   - Click door → "Unlock & Exit"
5. Victory screen should appear with:
   ✓ Classroom → Library portal background
   ✓ Golden trophy crest with pulsing glow
   ✓ Purple victory banner: "CLASSROOM ESCAPED!"
   ✓ Animated score count-up (0 → actual score)
   ✓ 4-column icon breakdown grid
   ✓ "Next Room Unlocked" card on right side
   ✓ Golden "Continue Adventure" button
```

### 2. Library Victory (Level 2 → Corridor Background)
```
1. From classroom victory → "Continue Adventure"
2. Complete library symbol memory trials (3 rounds)
3. Victory screen should show:
   ✓ Library → Corridor portal background
   ✓ "LIBRARY ESCAPED!" banner
   ✓ Score breakdown with "Incorrect Attempts" and "Timeouts"
   ✓ "Rounds Completed: 3 / 3" summary stat
```

### 3. Corridor Victory (Level 3 → Science Lab Background)
```
1. From library victory → "Continue Adventure"
2. Navigate maze, avoid traps, collect security key, reach exit
3. Victory screen should show:
   ✓ Corridor → Science Lab portal background
   ✓ "CORRIDOR ESCAPED!" banner
   ✓ "Trap Encounters" and "Failed Attempts" penalties
   ✓ "Extra Moves" and "Remaining Energy" extra rows
   ✓ "Total Movements" summary stat
```

### 4. Laboratory Victory (Level 4 → Main Gate Background)
```
1. From corridor victory → "Continue Adventure"
2. Rotate mirrors to direct laser to target
3. Victory screen should show:
   ✓ Science Lab → Main Gate portal background
   ✓ "SCIENCE LAB ESCAPED!" banner
   ✓ "Room 4 of 4 Cleared • Security Deactivated" badge
   ✓ "Excess Rotations" and "Failed Attempts" penalties
   ✓ "Rotations Used" summary stat
   ✓ Golden "Escape School" button (instead of "Continue Adventure")
```

## Visual Verification Checklist

### Desktop (1920×1080, 1366×768, 1280×720)
- [ ] Background fills entire viewport without cropping portal
- [ ] Scoreboard positioned in left-center empty area
- [ ] Reward cards positioned near right-side portal
- [ ] Golden crest visible and centered
- [ ] Purple banner spans full width with clip-path effect
- [ ] Score display: 7xl-8xl font size, golden glow
- [ ] Icon grid: 4 columns, equal spacing
- [ ] Buttons: Full width on each row, 3D elevation visible
- [ ] No horizontal scrolling required
- [ ] All text readable against background

### Mobile (390×844)
- [ ] Background scales properly
- [ ] Single-column layout
- [ ] Icon grid: 2 columns (stacked 2×2)
- [ ] Reward cards stack below scoreboard
- [ ] Buttons: Full width, stack vertically
- [ ] Touch targets: min 44×44px
- [ ] Text remains readable
- [ ] No content cutoff or overflow

### Animations (prefers-reduced-motion: no-preference)
- [ ] Golden crest fades in with scale (0.8s)
- [ ] Crest pulsing glow animation (2s infinite)
- [ ] Purple banner slides in horizontally (0.6s)
- [ ] Room badge fades in
- [ ] Room title fades + slides up
- [ ] Score counts up from 0 to actual (1.5s, smooth)
- [ ] Breakdown panel fades + slides up
- [ ] Cumulative panel fades + slides up
- [ ] Reward cards fade + slide from right
- [ ] Navigation buttons fade + slide up
- [ ] All animations have proper delays (staggered sequence)

### Reduced Motion Mode
- [ ] Enable: System Settings → Accessibility → Reduce motion
- [ ] All animations should instant/skip
- [ ] Score should display immediately (no count-up)
- [ ] No scale/translate/opacity transitions
- [ ] Static golden glow (no pulse)
- [ ] Content still readable and functional

### Interactive Elements
- [ ] "Return to School Map" button → navigates to /map
- [ ] "Continue Adventure" button → navigates to next level
- [ ] "Escape School" button (lab only) → navigates to /escape
- [ ] "Inspect Solved Room" button → triggers read-only mode
- [ ] All buttons show 3D hover effect (elevation + glow)
- [ ] Golden "Continue" button has brighter hover state
- [ ] Button disabled during sync (shows "Validating...")

### Sync States
- [ ] **Idle:** Buttons enabled, no banner
- [ ] **Submitting:** "Validating..." text, spinner indicator, buttons disabled
- [ ] **Error:** Red error banner with retry button, main buttons disabled
- [ ] **Synced:** Normal state, all buttons enabled

### Content Accuracy
- [ ] Points earned matches actual score (not hardcoded)
- [ ] Wrong answers count accurate
- [ ] Hints used count accurate
- [ ] Deductions calculated correctly
- [ ] Completion time formatted correctly (mm:ss)
- [ ] Cumulative score updates across levels
- [ ] Progress bar percentage accurate
- [ ] Next room label matches level
- [ ] Reward text matches inventory item

### Typography & Colors
- [ ] Display titles: Cinzel Decorative font
- [ ] Headings/labels: Space Grotesk font
- [ ] Body text: Inter font
- [ ] Scores/numbers: Space Mono font with tabular-nums
- [ ] Gold: `#FBBF24`, `#D4AF37`, `#FFD700` (gradient)
- [ ] Primary violet: `#A855F7`
- [ ] Secondary indigo: `#6366F1`
- [ ] Success green: `#22C55E`
- [ ] Danger red: `#EF4444`
- [ ] Warning amber: `#F59E0B`

### Edge Cases
- [ ] Perfect score (100/100): "Flawless midnight escape!" message
- [ ] High score (80-99): "Great detective work!" message
- [ ] Low score (0-79): "You made it out intact!" message
- [ ] Zero deductions: Shows "0" not "-0"
- [ ] Long text in breakdown rows: No overflow, proper wrapping
- [ ] Very long completion time: Formats correctly
- [ ] Review mode: "Completed Summary" badge appears
- [ ] No inspect callback: Button hidden
- [ ] No reward text: Card hidden

## Cross-Browser Testing
- [ ] Chrome/Edge (Chromium)
- [ ] Firefox
- [ ] Safari (macOS/iOS)

## Performance Checks
- [ ] Background image loads with priority (no layout shift)
- [ ] Animations are smooth (60fps)
- [ ] No console errors or warnings
- [ ] No memory leaks (check DevTools Memory tab)
- [ ] Score count-up doesn't block UI
- [ ] Hover effects are instant (no lag)

## Accessibility Checks
- [ ] Tab navigation works through all buttons
- [ ] Enter/Space activates focused buttons
- [ ] Screen reader announces score updates
- [ ] Color contrast passes WCAG AA (4.5:1 for text)
- [ ] Focus indicators visible on all interactive elements
- [ ] No keyboard traps
- [ ] Proper heading hierarchy (h1 for room title)

## Regression Tests
- [ ] Old completion screens no longer appear
- [ ] Navigation callbacks still fire correctly
- [ ] Store actions not affected
- [ ] Score calculations unchanged
- [ ] Leaderboard still receives correct data
- [ ] Read-only mode still functions
- [ ] Escape sequence after lab completion unaffected

---

## Expected vs Actual Comparison

### Before (Old Design)
- Centered card (max-w-2xl)
- White background with green success border
- Lock icon in circle
- Two-column score grid (desktop)
- Small progress bar
- Generic purple/green pills for unlocks
- Standard Material UI button styles

### After (New Design)
- Fullscreen cinematic background
- Golden ornamental crest with pulsing glow
- Royal purple victory banner with fabric effect
- Large animated score (7xl-8xl font)
- 4-column icon-based breakdown grid
- Ornamental golden corners on panels
- Premium 3D golden gradient buttons
- Reward cards positioned near portal
- Translucent glass-morphism panels

---

## Quick Smoke Test (5 minutes)
If short on time, verify these critical paths:

1. ✅ Classroom completion shows correct background
2. ✅ Score counts up from 0 to actual
3. ✅ Golden crest appears with glow
4. ✅ Purple banner displays room title
5. ✅ Continue button navigates correctly
6. ✅ Responsive layout works on mobile
7. ✅ No console errors
8. ✅ TypeScript/ESLint passed

---

## Reporting Issues

### Format
```
**Screen:** Classroom / Library / Corridor / Laboratory
**Browser:** Chrome 130 / Firefox 132 / Safari 17
**Viewport:** 1920×1080 / 390×844
**Issue:** [Description]
**Expected:** [What should happen]
**Actual:** [What actually happened]
**Screenshot:** [Optional]
```

### Common Issues to Check
- Background image 404 (verify files in `/public/images/victory/`)
- Animation jank (check GPU acceleration in DevTools)
- Layout shift during load (verify Image priority prop)
- Text overflow on small screens (check responsive breakpoints)
- Score stuck at 0 (verify count-up timer cleanup)
- Buttons not clickable (check z-index stacking)
- Portal covered by scoreboard (adjust grid column spans)

---

## Final Sign-Off

After completing all tests above, verify:

✅ All 4 level completions display correct backgrounds
✅ Animations are smooth and respect reduced-motion
✅ All functionality preserved (navigation, sync, inspection)
✅ Responsive layout works across all target viewports
✅ No console errors or accessibility violations
✅ Performance is acceptable (smooth 60fps animations)

**Status:** ☐ PASS / ☐ NEEDS FIXES

**Tested by:** _______________
**Date:** _______________
**Notes:** _______________
