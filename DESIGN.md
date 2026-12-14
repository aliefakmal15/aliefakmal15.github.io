---
version: alpha
name: SCST1133 Data Engineering E-Portfolio
description: An engineering specification sheet and chromatic technical drawing dossier for UTM SCST1133, pairing the Mint paper light mode and obsidian emerald dark mode with a WCAG-AAA five-chapter chromatic spectrum across scroll, CLO filters, and interactive cards.
colors:
  primary: "#0B3D2E"
  primary-hover: "#072B20"
  on-primary: "#FFFFFF"
  chapter-cyan: "#0C4A5E"
  chapter-cyan-hover: "#083545"
  chapter-amber: "#7A4706"
  chapter-amber-hover: "#5C3404"
  chapter-copper: "#8C3619"
  chapter-copper-hover: "#6B2812"
  chapter-indigo: "#2B3A7A"
  chapter-indigo-hover: "#1E2A5C"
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
  dark-chapter-cyan: "#38D6E8"
  dark-chapter-amber: "#F0B44C"
  dark-chapter-copper: "#F2845C"
  dark-chapter-indigo: "#93A8FF"
  aura-emerald: "#18B889"
  aura-cyan: "#1CA8C4"
  aura-amber: "#DF9B2F"
  aura-copper: "#E36B42"
  aura-indigo: "#6D82F2"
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

<!-- impeccable:design-map -->
Name: SCST1133 Data Engineering E-Portfolio
Colors: primary #0B3D2E, primary-hover #072B20, on-primary #FFFFFF, chapter-cyan #0C4A5E, chapter-cyan-hover #083545, chapter-amber #7A4706, chapter-amber-hover #5C3404, chapter-copper #8C3619, chapter-copper-hover #6B2812 (+32 more in the frontmatter)
Fonts: Archivo (headline-display, headline-lg, headline-sm, headline-md); Inter (body-lg, body-md, body-sm, label-md); JetBrains Mono (label-sm)
Spacing: xs 4px, sm 8px, md 16px, lg 32px, xl 64px, 2xl 120px
Radius: none 0px, sm 2px, md 4px, full 9999px
Elevation:
- Zero resting shadows.
- Floating dialogs only: ⌘K
Don't:
- Don't add resting glows on every card, glassmorphism blur, neon/rainbow gradients, dot-grid page backgrounds, emojis, em dashes, or invented metrics/testimonials.
- Don't put decorative numbers on sections (`02`, `03`) or sub-blocks (`5.1`, `Part 1`); keep `01` to `06` strictly for Journey themes and Artifacts.
- Don't lock tall sections (`#journey`, `#artifacts`, expanded drawers), touch/mobile scrolling, artifact reading pages, browser shortcuts (`Ctrl+wheel`, `Ctrl+K`), native scrollbar dragging, or Print/PDF.
Do:
- Do preserve `utm-fc-logo.png` at `height: 38px; width: auto;` with zero CSS filters and zero animations in both themes.
- Do keep every above-the-fold element visible on initial paint with zero JS pre-hiding, no preloader curtain, and no cross-page transition veil.
- Do force clean light-mode output in `@media print`, expanding `<details>` and showing all 6 artifacts regardless of active filter.
Full: .impeccable/design-full.md (read a section when you need its detail)
