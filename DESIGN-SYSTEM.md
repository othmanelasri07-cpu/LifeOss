# Premium Design System — Liquid Glass & Interface Excellence

Project-scoped design reference for OpenCode. This document unifies the installed design/UX skills into a single disciplined workflow. It is **not** a mandate to make every interface look identical — design according to each project's purpose. Use it as the standards baseline, then specialize per brief.

## Installed design skills (active in this environment)

| Skill | Role | When to load |
|---|---|---|
| `ui-ux-design` | Lead design direction for responsive, accessible Next.js/React/TS interfaces | New UI, redesign, UX review |
| `better-web-ui` skills (`frontend-design`, `setup`, `audit`, `critique`, `polish`, `normalize`, `extract`) | Interface composition, visual quality, design-system enforcement | Every UI task |
| `better-ui` | Micro-detail polish: radius, shadows, icons, motion restraint, scale-on-press | Component polish, "make it feel better" |
| `better-colors` | OKLCH color systems, palette generation, contrast, gamut, Tailwind v4 theming | Color system work, dark mode |
| `better-typography` | Typefaces, type scale, variable fonts, heading hierarchy, readability | Typography tasks |
| `better-layout` | Spacing systems, grouping, reading order, breakpoints, RTL, container queries | Layout structure |
| `better-accessibility` / `a11y` | Keyboard, screen reader, ARIA, focus, WCAG, hit areas, reduced motion | Accessibility review & remediation |
| `depth` | Elevation, raised/inset surfaces, layered overlap, shadow behavior | Depth & layering |
| `animate` / `motion-framer` / `gsap-*` / `react-spring-physics` | Purposeful motion, micro-interactions, spring physics, scroll-driven animation | Motion & micro-interactions |
| `arrange`, `hierarchy`, `quieter`, `bolder`, `distill`, `empty-state`, `forms`, `imagery`, `search`, `showcase`, `delight`, `harden`, `localize`, `onboard`, `optimize`, `security-ux`, `test` | Specialized interface concerns | As triggered by the task |
| `threejs-*`, `r3f-*`, `blender-web-pipeline`, `spline-interactive` | 3D interfaces, WebGL, React Three Fiber, Blender-to-web pipeline | 3D interface work |
| `qa-review` / `review-loop` | Visual QA, evidence-backed review-and-improvement loop | Pre-ship QA |


## LifeOS implementation notes (source of truth)

For the LifeOS app, the Stitch exports and the current implementation take precedence over generic rules above:
- Light app canvas and subtle surface: `#F7F7F7`; white is reserved for elevated cards.
- Typography: Nunito for Latin scripts, Cairo for Arabic RTL. Do not replace Nunito with a generic geometric sans-serif.
- Keep the app's Duolingo-inspired tactile controls, 2px structural borders, rounded cards, and mobile-first layout; use Liquid Glass only for the navigation/header surfaces where implemented.
- Quick Add intentionally exposes three primary tiles (Transaction, Task, Habit). Savings Goals are created from Finance, not a fourth Quick Add tile.
- Preserve the dynamic English/French/Arabic localization, RTL behavior, and light/dark themes. Do not edit canonical Stitch exports while implementing the app.

## Core design standards

### 1. Design according to purpose (no uniformity mandate)
- Open with the **subject matter**, not a template. A dashboard for financial analysts looks nothing like a toy for 8–11 year olds.
- Confirm the brief's subject, audience, and primary job before choosing palette, typography, or layout.
- Avoid AI-generated defaults: single-word italic accents, all-caps labels, numbered non-sequences, identical rounded cards, soft grey shadows, tracked-out ALL-CAPS eyebrows, `→` on every link.

### 2. Liquid Glass (Apple-inspired) — apply selectively
Use Liquid Glass surfaces where the project calls for premium, translucent depth — not on every surface.

| Element | Guidance |
|---|---|
| Background glass | `backdrop-filter: blur()` + translucent fill; preserve legibility beneath |
| Surface layering | Elevated glass sheets over a base; each layer slightly darker/lighter depending on mode |
| Border | 1px hairline at edge of glass surface; white/black at low opacity (never tinted) |
| Shadow | Soft, layered `box-shadow` for elevation; borders only for structure/state |
| Contrast | Maintain WCAG AA minimum on glass; test text over blurred backgrounds |
| Motion | Subtle refraction/shift on hover; respect `prefers-reduced-motion` |

### 3. Color system (OKLCH)
- Load `better-colors` before color work.
- One perceptual space per project; don't mix hex/RGB/OKLCH tokens arbitrarily.
- Define semantic tokens (primary, surface, inverse, accent, danger, etc.) — one meaning per color.
- Dark mode: distinct appearance, not an inverted light mode.
- Gamut-aware: clamp high-chroma OKLCH to displayable sRGB; provide P3 fallback.

### 4. Typography
- One or two type families max; clearly distinct if two.
- Set a type scale; intentional weights/widths/spacing.
- Body line length < 80 characters; serif body may run slightly longer with more line-height.
- No all-caps labels; no single-word italic accent defaults.

### 5. Spacing & layout
- Reusable design tokens; consistent spacing scale; no arbitrary repeated values.
- Responsive breakpoints; container queries where supported; safe areas; RTL logical properties.
- Grouping and reading order; progressive disclosure.

### 6. Depth & elevation
- `outerRadius = innerRadius + padding` (concentric border radius).
- Optical over geometric alignment.
- Shadows for elevation; borders for structure/state.
- Layered overlap communicates hierarchy; flat = confusing.

### 7. Motion & micro-interactions
- Purposeful motion only; one orchestrated page-load moment max.
- CSS transitions interruptible; keyframes for one-off staged sequences.
- Enter/stagger (~100ms) for infrequent hierarchy communication; soft exits.
- `scale(0.96)` on press; never below `0.95`.
- No `transition: all`; specify exact properties.
- `will-change` sparingly (transform/opacity/filter only).
- Respect `prefers-reduced-motion`; `initial={false}` to kill unwanted load entrances.

### 8. Accessibility (mandatory)
- Semantic HTML, keyboard navigation, visible focus, labels, alt text, dialog focus management, error announcements, color contrast, heading hierarchy, table semantics, form instructions.
- No clickable `<div>` where a button/link fits.
- Reduced motion respected; hit areas sufficient.

### 9. Visual QA
- Load `qa-review` / `review-loop` / `audit` before shipping.
- Walk every state (hover, focus, active, loading, empty, error).
- Replay motion at 10% speed in DevTools Animations panel.
- Verify on mobile/tablet/desktop; check responsive layout remains usable.
- Confirm no new console errors; production build succeeds.

## Design tokens reference (starter — customize per project)

```css
:root {
  /* Liquid Glass */
  --glass-bg: oklch(1 0 0 / 0.55);
  --glass-border: oklch(1 0 0 / 0.45);
  --glass-shadow: 0 8px 32px oklch(0 0 0 / 0.12);
  /* Surface */
  --surface: oklch(1 0 0 / 1);
  --surface-hover: oklch(0.97 0 0 / 1);
  /* Semantic */
  --primary: oklch(0.65 0.18 260);
  --primary-hover: oklch(0.6 0.2 260);
  --danger: oklch(0.6 0.2 25);
  /* Spacing scale (px) */
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px; --space-8: 32px;
  /* Radius */
  --radius-sm: 6px; --radius-md: 10px; --radius-lg: 16px;
}
```

Tailor token names and values to the project's brand and purpose. Do not copy this verbatim into every project.

## Workflow

1. **Setup** — load `setup` (better-web-ui) to gather audience, brand, UX goals, implementation defaults.
2. **Design plan** — color (4–6 named hex/OKLCH), type (faces + roles), layout (ASCII wireframes + alignment), principles.
3. **Review plan vs brief** — revise anything that reads like a generic default.
4. **Build** — implement per plan, using component-specific skills.
5. **Critique & QA** — `critique`, `audit`, `polish`, `qa-review`, accessibility check.
6. **Ship** — `polish` final pass; verify build, tests, responsive states.

## When to skip
- Backend-only tasks: design skills do not apply.
- The brief explicitly requests one of the "generic defaults": follow the brief — the brief's words win.

---

*This file is project-scoped reference documentation. It does not modify any global OpenCode settings and does not alter existing working configurations.*