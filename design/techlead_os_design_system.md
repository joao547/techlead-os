---
name: "TechLead OS"
description: "A calm, tactile light-mode design system for software team activity tracking and vacation conflict visibility."
---

## Overview

TechLead OS is built for software engineering leads and developers who want the clarity of a Kanban board without the bureaucratic weight of enterprise trackers. The interface feels calm, structured, and immediate: cool mist surfaces keep focus on the work, deep teal anchors primary actions, and warm amber/coral alerts surface vacation scheduling conflicts before they derail a sprint.

The visual language pairs **Sora** for crisp geometric headings, **Manrope** for legible UI copy, and **JetBrains Mono** for task identifiers and date ranges, set on a **Soft Tactile** surface system with subtle hairline borders and zero heavy drop shadows.

## Colors

The palette pairs a cool mist neutral surface (`#F7FAF8`) with a Deep Teal primary (`#005C55` / `#0F766E`) for focus and primary actions, and a Coral secondary (`#BA0035`) for urgent accents. Semantic warning tokens (`#B45309` / `#FEF3C7`) are reserved strictly for vacation overlap alerts, and success tokens (`#15803D` / `#DCFCE7`) indicate available team capacity.

- **Primary:** Deep Teal anchors primary buttons, active navigation indicators, and focus rings.
- **Warning:** Warm Amber highlights vacation-overlap badges on activity cards and assignment conflict banners.
- **Surfaces:** Tonal neutral tiers (`surface` → `surface-container-low` → `surface-container-lowest`) separate board columns from elevated cards without heavy shadows.

```yaml
colors:
  primary: "#005C55"
  on-primary: "#FFFFFF"
  primary-container: "#0F766E"
  on-primary-container: "#FFFFFF"
  secondary: "#BA0035"
  on-secondary: "#FFFFFF"
  secondary-container: "#FFDADA"
  on-secondary-container: "#68001A"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  background: "#F7FAF8"
  on-background: "#181C1C"
  surface: "#F7FAF8"
  surface-dim: "#D7DBD9"
  surface-bright: "#FFFFFF"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F4F3"
  surface-container: "#EBEFED"
  surface-container-high: "#E5E9E7"
  surface-container-highest: "#E0E3E1"
  on-surface: "#181C1C"
  surface-variant: "#D9E5E2"
  on-surface-variant: "#3E4947"
  outline: "#6E7977"
  outline-variant: "#BDC9C6"
  inverse-surface: "#2D3130"
  inverse-on-surface: "#EEF1F0"
```

## Typography

**Sora** drives page titles and column headers with crisp geometric clarity. **Manrope** handles all card titles, body copy, and interactive controls at comfortable line heights. **JetBrains Mono** renders task keys (`TL-104`) and date ranges (`12–18 Dez`) with tabular alignment so schedules scan cleanly across columns.

```yaml
typography:
  display-md:
    fontFamily: "Sora"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Sora"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Sora"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Sora"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

TechLead OS uses a **Fluid Workspace Grid** for the Kanban board with a slim top navigation bar (`56px` height) and horizontal 4-column board tracks (`grid-cols-4` on desktop, collapsing on smaller viewports). All spacing follows a strict `4px` / `8px` grid so column headers, card padding, and action bars align cleanly.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering and subtle `1px` hairline borders (`outline-variant`)** rather than drop shadows. The board canvas sits on `surface` (`#F7FAF8`), Kanban columns sit on `surface-container-low` (`#F1F4F3`), and interactive activity cards sit on `surface-container-lowest` (`#FFFFFF`) with a crisp `1px` border. Modals and popovers use `surface-container-lowest` with a `scrim` backdrop and a single soft ambient shadow.

## Shapes

The **Soft Tactile** shape language uses `8px` corners on activity cards and columns, `6px` corners on buttons, inputs, and alert badges, and `9999px` pills for member avatars and status counts.

```yaml
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and functional. Hover states on cards and buttons respond in `120ms`, while assignment modals and conflict banners enter smoothly in `200ms` with deceleration easing. Nothing loops or animates purely for decoration.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, practical, and calm in Brazilian Portuguese (`pt-BR`). Avoid corporate jargon or robotic phrasing.
- **Capitalisation:** Sentence case across headings, column titles, buttons, and badges (e.g., "Nova atividade", "Em progresso", "Férias programadas").
- **Terminology:** Use "Atividade" (not "Ticket" or "Issue"), "Responsável" (not "Assignee"), and "Férias programadas" for scheduled time off.
- **Action labels:** Verb-led and specific ("Criar atividade", "Atribuir mesmo assim", "Trocar responsável").
- **Dates:** Short Brazilian format (`12–18 Dez`, `15 Dez – 02 Jan`) in `JetBrains Mono` with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
