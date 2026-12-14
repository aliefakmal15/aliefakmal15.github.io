---
version: alpha
name: SCST1133 Data Engineering E-Portfolio
description: An engineering specification sheet and technical drawing dossier for UTM SCST1133, styled with the 4-stop Mint palette (#04140F, #0B3D2E, #2DD4A3, #E6FFF7) across crisp mint paper light mode and obsidian emerald dark mode.
colors:
  primary: "#0B3D2E"
  primary-hover: "#072B20"
  on-primary: "#FFFFFF"
  neutral: "#F3FBF8"
  surface: "#FFFFFF"
  surface-subtle: "#E6FFF7"
  on-surface: "#04140F"
  secondary: "#2F574A"
  border: "#C5E6DA"
  control-border: "#4B7567"
  dark-primary: "#2DD4A3"
  dark-primary-fill: "#2DD4A3"
  dark-primary-hover: "#4BE0B4"
  dark-on-primary: "#04140F"
  dark-neutral: "#04140F"
  dark-surface: "#0A1F19"
  dark-surface-subtle: "#0F2B23"
  dark-on-surface: "#E6FFF7"
  dark-secondary: "#93BDB0"
  dark-border: "#1C4539"
  dark-control-border: "#3B7362"
  code-bg: "#04140F"
  code-ink: "#E6FFF7"
  dark-code-bg: "#030E0B"
typography:
  headline-display:
    fontFamily: Archivo, system-ui, sans-serif
    fontSize: 52px
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Archivo, system-ui, sans-serif
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.02em
  headline-sm:
    fontFamily: Archivo, system-ui, sans-serif
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Archivo, system-ui, sans-serif
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.55
  body-md:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  body-sm:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Inter, system-ui, sans-serif
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.2
  label-sm:
    fontFamily: JetBrains Mono, ui-monospace, monospace
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0.02em
rounded:
  none: 0px
  sm: 2px
  md: 4px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 32px
  xl: 64px
  2xl: 120px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 12px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-primary-dark:
    backgroundColor: "{colors.dark-primary-fill}"
    textColor: "{colors.dark-on-primary}"
  button-primary-dark-hover:
    backgroundColor: "{colors.dark-primary-hover}"
    textColor: "{colors.dark-on-primary}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    padding: 12px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 24px
  card-dark:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-on-surface}"
    rounded: "{rounded.md}"
    padding: 24px
  spec-cell:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-sm}"
  spec-cell-dark:
    backgroundColor: "{colors.dark-neutral}"
    textColor: "{colors.dark-secondary}"
    typography: "{typography.label-sm}"
  status-pending:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
  status-pending-dark:
    backgroundColor: "{colors.dark-surface-subtle}"
    textColor: "{colors.dark-secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
  control-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.control-border}"
  control-outline-dark:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-control-border}"
  hairline-divider:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.border}"
  hairline-divider-dark:
    backgroundColor: "{colors.dark-neutral}"
    textColor: "{colors.dark-border}"
  code-block:
    backgroundColor: "{colors.code-bg}"
    textColor: "{colors.code-ink}"
    rounded: "{rounded.md}"
  code-block-dark:
    backgroundColor: "{colors.dark-code-bg}"
    textColor: "{colors.code-ink}"
    rounded: "{rounded.md}"
---

# SCST1133 Data Engineering E-Portfolio

Dial: ENERGY 2 / RHYTHM 3 / MOTION 3

## Overview

Physical reference: an engineering specification sheet and dimensional technical drawing dossier for UTM Faculty of Computing course SCST1133 (Data Engineering Ecosystem). Primary reader is the lecturer grading rubric coverage (Sections A to F, CLO evidence, connected reflections, Print/PDF export); secondary reader is an engineering recruiter scanning technical discipline. Surfaces stay calm, gridded, and hairline-ruled with sharp 2 to 4px corners, zero resting shadows, and full-color documentary photography.

## Colors

- **Mint 4-Stop Palette (`#04140F` obsidian, `#0B3D2E` pine, `#2DD4A3` emerald mint, `#E6FFF7` ice mint):** Primary `{colors.primary}` (`#0B3D2E` light, 11.6:1 on ground) and `{colors.dark-primary}` (`#2DD4A3` dark, 9.0:1 on surface; `#04140F` ink on `#2DD4A3` fills at 9.9:1). The four stops map directly to structured roles: top 3px 4-swatch header bar, Published badges (`#0B3D2E` light / `#2DD4A3` dark), CLO tags (`#E6FFF7`+`#2DD4A3` light / translucent mint dark), and In Progress badges (`#E6FFF7` ice mint light / `#0F2B23` dark).
- **Neutrals (Light):** Pale mint paper ground `{colors.neutral}` (`#F3FBF8`), elevated plate `{colors.surface}` (`#FFFFFF`), recessed ice-mint well `{colors.surface-subtle}` (`#E6FFF7`), primary obsidian ink `{colors.on-surface}` (`#04140F`, 18.0:1), muted pine `{colors.secondary}` (`#2F574A`, 7.7:1), structural hairline `{colors.border}` (`#C5E6DA`), interactive control boundary `{colors.control-border}` (`#4B7567`).
- **Neutrals (Dark):** Re-derived obsidian-emerald palette matching Folder paper 26: ground `{colors.dark-neutral}` (`#04140F`), raised card surface `{colors.dark-surface}` (`#0A1F19`), nested surface `{colors.dark-surface-subtle}` (`#0F2B23`), primary ice-mint ink `{colors.dark-on-surface}` (`#E6FFF7`, 18.0:1), muted seafoam `{colors.dark-secondary}` (`#93BDB0`, 9.1:1), structural hairline `{colors.dark-border}` (`#1C4539`), interactive control boundary `{colors.dark-control-border}` (`#3B7362`).
- **UTM Logo rule:** `utm-fc-logo.png` has a solid `#FFFFFF` background. In light mode it sits flush on the `#FFFFFF` header; in dark mode it sits inside a crisp `#FFFFFF` padded backing plate (`padding: 4px 8px; border-radius: 3px`) with zero CSS filters and zero animations on the `<img>`.

## Typography

- **Display (`Archivo` 600 and 700):** Hero title (`clamp(2.25rem, 4.2vw, 3.375rem)`, tracking `-0.025em`, line-height `1.04`) and section `h2` (`clamp(1.75rem, 3vw, 2.5rem)`, tracking `-0.02em`, line-height `1.1`). Chosen for its engineered industrial neo-grotesk precision that pairs cleanly with Inter without default AI look.
- **Body & UI (`Inter` 400 and 500):** Body at `1rem` (16px, line-height `1.6`, measure `max-width: 65ch`), artifact reflections at `1.0625rem` (17px, line-height `1.7`), compact metadata at `0.875rem` (14px). Never use body copy below 14px or functional labels below 12px.
- **Technical Mono (`JetBrains Mono` 400 and 500):** Strictly reserved for meaningful technical identifiers: artifact IDs (`01` to `06`), journey theme IDs (`01` to `06`), CLO tags (`CLO1`, `CLO2`, `CLO3`), course codes (`SCST1133`), keyboard shortcut (`⌘K`), drawing cell keys, and code blocks. Always apply `font-variant-numeric: tabular-nums`.
- **Weights cap:** Three visual weights across the page (`400` reading, `500` UI emphasis, `600/700` Archivo display headings; do not load `Inter 600`). Set `font-synthesis: none`, `text-wrap: balance` on headings, and `text-wrap: pretty` on paragraphs.

## Layout

- **4px spacing grid:** Tokens `4 / 8 / 16 / 24 / 32 / 48 / 64 / 96 / 120 / 144px`. Container max width `1200px` (`75rem`), gutters `clamp(1rem, 3.5vw, 2.5rem)`. Artifact reading column `720px` with `1040px` breakout media.
- **Varied section rhythm (RHYTHM 3):** Vary vertical padding across sections (`88px`, `112px`, `128px` on desktop; `56px` to `80px` on phone) and never repeat the same internal layout in adjacent sections:
  1. Hero Title Block (2-column dimensional title-block grid + portrait plate)
  2. Interactive Lifecycle Schematic (full-width 4-stage horizontal engineering flow)
  3. Profile Specification Matrix (3-column hairline skills grid + 2 collapsible drawers)
  4. Learning Journey (vertical scroll-drawn transit rail + 6 structured stations)
  5. Selected Work & Evidence (CLO Flip filter + asymmetric featured published cards above compact 2-column pending ledger)
  6. Artifact Reflections (full-width horizontal hairline index rows)
  7. Course Learning Summary (3-column vertical hairline split)
- **Breakpoints (mobile-first in `rem`):** Base `<40rem` (640px phone), `40rem` (tablet), `60rem` (960px desktop nav & multi-column layouts), `75rem` (1200px wide reflection margin notes), `85rem` (1360px wide desktop slide rail).

## Elevation & Depth

- **Zero resting shadows.** Separate layers using tone step (`--bg` to `--surface`) and `1px solid var(--border)` hairlines, never hairline plus shadow together.
- **Floating dialogs only** (`⌘K` Quick Jump `<dialog>` and Evidence Lightbox `<dialog>`) carry elevation: `0 20px 44px -12px rgba(20, 21, 24, 0.22)` in light mode, and `inset 0 0 0 1px var(--border)` plus dark backdrop scrim `rgba(8, 9, 11, 0.72)` in dark mode (no drop shadows on dark).

## Shapes

- **Concentric mechanical radii:** `4px` (`--r-card`) for outer frames, title blocks, cards, and modals; `2px` (`--r-control`) for buttons, inputs, tags, and inner nested elements; `0px` for full-bleed evidence images inside bordered frames; `9999px` strictly reserved for `CLO1`/`CLO2`/`CLO3` tags and circular timeline nodes.
- **Consistent border weight:** `1px solid` everywhere; active or selected boundaries shift to `--ink` or `--accent` without changing border width (zero layout shift).

## Components

- **Buttons & controls:** Minimum `44px` height (`48px` under `@media (pointer: coarse)`), `white-space: nowrap`, `cursor: pointer`, `touch-action: manipulation`. Distinct default, `:hover` (gated inside `@media (hover: hover) and (pointer: fine)`), `:focus-visible` (`2px solid var(--accent)`, `outline-offset: 2px`, instant), `:active` (`transform: scale(0.97)` within `120ms`), and `disabled` (`opacity: 0.55`, `cursor: not-allowed`).
- **Header (`64px`):** Sticky light `#FFFFFF` / dark `#0A1F19` surface with a 3px 4-swatch Mint top bar and `1px solid var(--border)` bottom rule. Desktop (`>=60rem`): UTM logo + `SCST1133`, 5 single-word nav links (`Profile`, `Journey`, `Artifacts`, `Reflections`, `Summary`) with Mint active indicator, Theme toggle, `⌘K` button. Mobile (`<60rem`): UTM logo left, Theme toggle + labeled `Menu` button right (fits cleanly down to 320px).
- **Full-screen mobile menu sheet:** Opens below `60rem` with 48px touch rows for all 6 sections, Quick Jump button, GitHub/LinkedIn links, Print button, focus trap, and Escape/Close dismissal.
- **Artifact pages:** Shared sticky header (UTM logo left; desktop `>=48rem` shows `Back to Artifacts`, Theme toggle, `⌘K`; below `48rem` shows only Theme toggle + `⌘K` so `320px` viewports keep 50px+ clearance), plus an always-visible `<nav aria-label="Breadcrumb">` (`Portfolio / Artifacts / 0X`) right above the artifact title in `<main>`. Includes in-page quick-jump strip (`Evidence / Reflection / Credits`), honest `In Progress` banner on artifacts `03` to `06`, accessible click-to-zoom `<dialog>` Lightbox on real evidence photos, dedicated dark-safe code block surface (`#181A1D` light / `#0D0E10` dark with `1px solid var(--border)`), and 5 rubric reflection labels shown as margin notes (`>=75rem`) and inline mono tags (`<75rem`).

## Do's and Don'ts

- **Do** preserve `utm-fc-logo.png` at `height: 38px; width: auto;` with zero CSS filters and zero animations in both themes.
- **Do** keep every above-the-fold element visible on initial paint with zero JS pre-hiding, no preloader curtain, and no cross-page transition veil.
- **Do** force clean light-mode output in `@media print`, expanding `<details>` and showing all 6 artifacts regardless of active filter.
- **Don't** add gradients, glassmorphism blur, decorative glows, dot-grid page backgrounds, emojis, em dashes, or invented metrics/testimonials.
- **Don't** put decorative numbers on sections (`02`, `03`) or sub-blocks (`5.1`, `Part 1`); keep `01` to `06` strictly for Journey themes and Artifacts.
- **Don't** lock tall sections (`#journey`, `#artifacts`, expanded drawers), touch/mobile scrolling, artifact reading pages, browser shortcuts (`Ctrl+wheel`, `Ctrl+K`), native scrollbar dragging, or Print/PDF.

## Motion

- **Dial:** MOTION 3 (Expressive). Desktop Home (`>=60rem`, `prefers-reduced-motion: no-preference`) runs hybrid slide-deck stepping plus play-once progressive reveals; Artifact pages run unobstructed free Lenis scrolling with play-once one-by-one section reveals, active `.quick-jump` tracking, and a wide-desktop right-edge chapter rail (`>=75rem`). Reduced motion and Print/PDF remain static and unobstructed. All GSAP choreography is wrapped in `gsap.matchMedia()`.
- **Allowed motion (6 purposeful pieces + reading progress bar):**
  1. Desktop Home Hybrid Slide-Deck (`>=60rem`): smooth `lenis.scrollTo()` stepping (`560ms`, interruptible by keyboard/rail) across six balanced slides (`01` to `06`) on single-screen sections, with dynamic tall-section edge handoff (`#journey`, `#artifacts`, expanded `<details>` drawers) and a fixed right-edge `.slide-rail` at `>=85rem`.
  2. Progressive One-by-One Section Reveals: viewport-local GSAP `ScrollTrigger` entrances (`opacity` and `y`, preserving `visibility: visible` for keyboard `Tab` and screen readers) that leave Hero `#profile` (`data-slide="01"`) immediately painted at `opacity: 1`, cascade each unvisited section in smoothly one by one as it glides into view, and keep every visited section permanently at `opacity: 1` with zero flash or refresh when scrolling back.
  3. Full-width Interactive Lifecycle Schematic: animated GPU packet dots along connectors + `160ms` stage selection feedback (stopped under `prefers-reduced-motion: reduce`).
  4. Section B Learning Journey: ScrollTrigger-scrubbed vertical transit rail (`stroke-dashoffset`) synced cleanly with Lenis via `gsap.ticker`.
  5. Section C CLO filter: GSAP Flip sliding active pill indicator (`260ms`, `power2.inOut`) + smooth grid reflow (`380ms`).
  6. Restrained UI feedback: `150ms` to `200ms` `cubic-bezier(0.23, 1, 0.32, 1)` hover/border/focus states (gated by `@media (hover: hover)`), `120ms` `:active` scale `0.97`, plus GPU `scaleX` top reading progress bar.
- **Forbidden:** `transition: all`, layout-property animation (`width`, `height`, `top`, `left`), intro curtains, iris page veils, cursor followers, hover brand rolls, or hidden-at-rest above-the-fold elements.
- **Reduced motion:** Under `prefers-reduced-motion: reduce`, disable slide-deck stepping, hide `.slide-rail`, reset `[data-slide]` `min-height: auto`, stop packet flow, draw full Journey rail statically, disable Lenis and Flip translates, and keep instant or `<=150ms` opacity/color state transitions.

## Iconography

- Single library: pinned `Lucide 1.89.0` at `stroke-width: 1.5`.
- Minimal functional set only: `menu`, `x`, `sun`, `moon`, `printer`, `arrow-up`, `external-link`, `maximize-2`. Never use icons as decorative feature-card tiles. Every decorative icon beside text gets `aria-hidden="true"`; icon-only controls carry an explicit `aria-label`.
