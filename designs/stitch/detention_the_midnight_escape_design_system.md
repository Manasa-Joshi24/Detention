---
name: "Detention: The Midnight Escape"
description: "Atmospheric dark indie adventure game design system with midnight indigo surfaces, glowing violet interactive accents, and cinematic serif-plus-geometric typography."
---

## Overview

**Detention: The Midnight Escape** is a story-driven browser escape adventure set inside a haunted school at midnight. Designed for students aged 14 and above, the visual identity feels like a handcrafted indie mystery game—atmospheric, suspenseful, and tactile—rather than a corporate dashboard or generic web form.

The interface pairs deep midnight-indigo backgrounds with subtle translucent glassmorphism, glowing violet interactive affordances, and warm gold highlights for key discoveries and milestones. All imagery and UI elements remain student-friendly, relying on moonlight, purple fog, and architectural mystery rather than gore or disturbing horror.

## Colors

A dark-first palette anchored in deep midnight surfaces (`#090814`, `#17152E`, `#211831`) so glowing violet interactive elements (`#A855F7`), indigo secondary accents (`#6366F1`), and gold reward highlights (`#FBBF24`) read with crisp clarity.

- **Primary (`#A855F7`):** Glowing violet used for primary CTAs, active hotspots, and magical/mystical game cues.
- **Secondary (`#6366F1`):** Electric indigo used for secondary actions, pathway connections, and puzzle grid highlights.
- **Gold (`#FBBF24`):** Warm lantern-gold reserved for keys, achievements, high scores, and victory moments.
- **Status (`#22C55E`, `#F59E0B`, `#EF4444`):** Strictly semantic—used only for puzzle success, energy/noise warnings, and failure states.

```yaml
colors:
  surface: "#090814"
  surface-container-low: "#17152E"
  surface-container: "#211831"
  surface-container-high: "#2C2240"
  on-surface: "#F8FAFC"
  on-surface-variant: "#A5A3B5"
  primary: "#A855F7"
  on-primary: "#090814"
  primary-container: "#490080"
  on-primary-container: "#F0DBFF"
  secondary: "#6366F1"
  on-secondary: "#070610"
  secondary-container: "#2F2EBE"
  on-secondary-container: "#E1E0FF"
  gold: "#FBBF24"
  on-gold: "#090814"
  gold-container: "#432C00"
  on-gold-container: "#FFDEAD"
  success: "#22C55E"
  on-success: "#090814"
  success-container: "#0B3B1E"
  on-success-container: "#BBF7D0"
  warning: "#F59E0B"
  on-warning: "#090814"
  warning-container: "#452800"
  on-warning-container: "#FDE68A"
  danger: "#EF4444"
  on-danger: "#090814"
  danger-container: "#450A0A"
  on-danger-container: "#FECACA"
  outline: "#474554"
  outline-variant: "#302F3D"
```

## Typography

Four distinct Google Fonts establish clear narrative and gameplay hierarchy:
- **Cinzel Decorative** (`display-lg`, `display-md`): Reserved for the game title and major chapter/victory headlines.
- **Space Grotesk** (`headline-*`, `title-*`, `label-*`): Crisp geometric headings, room names, and button labels.
- **Inter** (`body-*`): Highly legible story dialogue, puzzle instructions, and riddle copy.
- **Space Mono** (`mono-*`): Tabular-numeral scores, countdown timers, clue counters, and room coordinates.

```yaml
typography:
  display-lg:
    fontFamily: "Cinzel Decorative"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 64px
    letterSpacing: 0.5px
  display-lg-mobile:
    fontFamily: "Cinzel Decorative"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: 0.25px
  display-md:
    fontFamily: "Cinzel Decorative"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: 0.25px
  display-md-mobile:
    fontFamily: "Cinzel Decorative"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: 0.2px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.15px
  headline-sm:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Space Grotesk"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Space Grotesk"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Space Grotesk"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-lg:
    fontFamily: "Space Mono"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Space Mono"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Space Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop screens target a `1440 × 900` full-bleed stage with centered max-width (`1280px`) HUD and interactive containers, keeping the illustrated haunted-school environment prominent. Mobile adaptations (`390 × 844`) collapse multi-column layouts into single-column flows with `44px+` touch targets, bottom-anchored directional controls or dialogue cards, and zero horizontal overflow.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved through tonal layering (`surface` → `surface-container-low` → `surface-container` → `surface-container-high`) combined with subtle translucent glassmorphism (`backdrop-blur-md` with `bg-surface-container/85`) over illustrated scenes. Interactive elements use crisp `1px` ghost borders (`outline-variant` or `primary/40`) and soft violet ambient glows rather than heavy drop shadows.

## Shapes

Containers use balanced, slightly architectural corners (`12px`–`16px`) that evoke vintage school plaques and sleek game HUDs, while action buttons use `12px` (`md`) or `9999px` (`full`) pills for badges and status chips.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion reinforces suspense and responsiveness without distracting from puzzle clarity. Interactive hotspots and buttons respond within `120ms`, while dialogue cards and overlays enter with a smooth `250ms` deceleration curve. All animations honor `prefers-reduced-motion` and animate only `transform`, `opacity`, and `color`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Atmospheric, mysterious, and encouraging—like an observant narrator guiding a student through a spooky late-night puzzle. Never punishing or graphic.
- **Capitalisation:** Title Case for room names, screen titles, and primary action buttons (`Enter Classroom`, `Start Adventure`); Sentence case for story dialogue, riddles, and hints.
- **Button labels:** Action-oriented verb phrases (`Begin Escape`, `Inspect Blackboard`, `Submit Answer`, `Return to Map`).
- **Numbers & timers:** Always rendered in `Space Mono` with `tabular-nums` (`12:00 AM`, `0/3 Clues`, `340 / 400`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
