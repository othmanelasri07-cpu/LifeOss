---
name: "LifeOS"
description: "A joyful, tactile, Duolingo-inspired light design system combining Finance, Plans & Reminders, and Habits with 3D push-buttons and playful gamification."
---

## Overview

LifeOS is a mobile-first personal life organizer that turns daily money tracking, reminders, and habit streaks into an energizing, clutter-free experience. Inspired by Duolingo's tactile, game-like clarity, the interface pairs crisp pure-white canvases with chunky 2px-bordered cards, juicy 3D push-buttons with 4px bottom edges, and celebratory streak/XP feedback.

The target audience is everyday mobile users who want an approachable, motivating command center for their day without the friction of forced sign-in walls or dense spreadsheet tables.

## Colors

LifeOS uses a crisp pure-white (`#FFFFFF`) primary canvas paired with soft cloud gray (`#F7F7F7`) section surfaces and `#E5E5E5` structural borders. High-energy semantic accents—vibrant green, sky blue, sunny gold, coral red, bright purple, and streak orange—are reserved for 3D tactile actions, category pills, progress bars, and gamification badges.

- **Feather Green (`#58CC02` / edge `#46A302`):** Primary action buttons, daily progress ring, habit completion, and positive income indicators.
- **Macaw Blue (`#1CB0F6` / edge `#1899D6`):** Secondary actions, Plans & Reminders, active date pills, and cloud sync cards.
- **Bee Gold (`#FFC800` / edge `#E5B400`):** Savings goals, XP milestones, and reward highlights.
- **Cardinal Red (`#FF4B4B` / edge `#EA2B2B`):** High-priority alerts, overdue/urgent bills, and destructive actions.
- **Beetle Purple (`#CE82FF` / edge `#A560E8`):** Habit trackers, XP momentum charts, and habit creation CTAs.
- **Fox Orange (`#FF9600`):** Daily streak flames and consistency badges.

```yaml
colors:
  surface: "#FFFFFF"
  surface-subtle: "#F7F7F7"
  border-subtle: "#E5E5E5"
  on-surface: "#3C3C3C"
  on-surface-muted: "#757575"
  white: "#FFFFFF"
  feather-green: "#58CC02"
  feather-green-edge: "#46A302"
  feather-green-tint: "#ECFCE0"
  feather-green-text: "#2B6C00"
  macaw-blue: "#1CB0F6"
  macaw-blue-edge: "#1899D6"
  macaw-blue-tint: "#E5F5FF"
  macaw-blue-text: "#006590"
  bee-gold: "#FFC800"
  bee-gold-edge: "#E5B400"
  bee-gold-tint: "#FFF7D6"
  bee-gold-text: "#7A5A00"
  cardinal-red: "#FF4B4B"
  cardinal-red-edge: "#EA2B2B"
  cardinal-red-tint: "#FFEBEB"
  cardinal-red-text: "#BA1A1A"
  beetle-purple: "#CE82FF"
  beetle-purple-edge: "#A560E8"
  beetle-purple-tint: "#F7EAFF"
  beetle-purple-text: "#6A1C9A"
  fox-orange: "#FF9600"
  fox-orange-edge: "#E07D00"
  fox-orange-tint: "#FFF2DE"
  fox-orange-text: "#8F4E00"
```

## Typography

LifeOS uses **Nunito** (closest Google Font match to Apple's SF Pro, which is unavailable on Google Fonts) in bold weights (600–800) across headings, button labels, and UI copy for a crisp iOS-native feel, paired with **Source Code Pro** for monospace figures when needed. All currency amounts, percentages, and timers use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Nunito"
    fontSize: 36px
    fontWeight: 800
    lineHeight: 42px
    letterSpacing: -0.6px
  display-lg-mobile:
    fontFamily: "Nunito"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Nunito"
    fontSize: 24px
    fontWeight: 800
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Nunito"
    fontSize: 20px
    fontWeight: 800
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Nunito"
    fontSize: 17px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Nunito"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Nunito"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Nunito"
    fontSize: 15px
    fontWeight: 800
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Nunito"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile-first single-column fluid layout (`390px` base viewport, gracefully centered up to `440px` or `max-w-md` on larger screens) with a strict `4px` / `8px` spacing rhythm. Generous `16px`–`20px` outer page margins and `16px` vertical gaps between cards keep every screen airy and thumb-friendly (minimum `48px` tap targets on all interactive controls).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 20px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

LifeOS avoids blurry drop shadows in favor of **chunky tactile borders**:
- Cards use crisp `2px solid #E5E5E5` borders with a `3px` solid `#E5E5E5` bottom lip (`border-2 border-b-[4px] border-border-subtle`) for a physical, pressable card feel.
- 3D tactile buttons use a `4px` darker bottom border (`border-b-4`) that compresses (`active:translate-y-[2px] active:border-b-2`) on tap.
- Persistent top status bar and bottom navigation bar sit cleanly on `#FFFFFF` with crisp `2px` `#E5E5E5` dividers.

## Shapes

Generous, friendly rounded corners throughout: `14px`–`16px` for 3D push-buttons and input fields, `18px`–`24px` for cards and bottom sheets, and `9999px` (`full`) for streak pills, progress bars, and floating action buttons.

```yaml
rounded:
  sm: 8px
  DEFAULT: 14px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Nunitoactions feel snappy and rewarding. Button presses compress down `2px` in `80ms`; checkboxes and habit check-ins pop with a quick scale bounce; bottom sheets slide up smoothly in `220ms`. Respect `prefers-reduced-motion`.

```yaml
motion:
  press:
    duration: 80ms
    delay: 0ms
    timingFunction: ease-out
  state-change:
    duration: 140ms
    delay: 0ms
    timingFunction: ease-out
  sheet-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, encouraging, concise, and action-oriented ("Keep your LifeOS safe!", "75% of Today Done", "Done!").
- **Capitalisation:** Sentence case for greetings, task titles, and helper text; Title Case for navigation labels, section headers, and 3D button CTAs (`+ Add Transaction`, `Save Transaction`, `Check In`).
- **Formatting:** Tabular numbers for all currency (`2,450 MAD`, `+6,000 MAD`, `-3,550 MAD`), percentages (`62%`), and times (`2:00 PM`, `09:00 AM`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Checkbox** → `@components/checkbox.html` — `checkbox-standard`, `checkbox-group`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
