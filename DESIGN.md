---
name: Riyan Maknojia Portfolio (pre-revamp baseline)
description: A dark terminal-style window mounted in a terracotta frame, set entirely in monospace.
colors:
  terracotta-frame: "#C97B6E"
  ink-on-frame: "#1a0f0d"
  frame-muted: "#7a3f35"
  nav-pill: "#1a1212"
  window-black: "#0e0e0e"
  card-surface: "#111111"
  raised-surface: "#1a1a1a"
  hairline: "#1e1e1e"
  divider: "#2a2a2a"
  text-primary: "#ffffff"
  text-body: "#aaaaaa"
  text-muted: "#666666"
  text-dim: "#555555"
  text-faint: "#444444"
  mint-signal: "#a6e3a1"
  status-blue: "#89b4fa"
  status-mauve: "#cba6f7"
  status-yellow: "#f9e2af"
typography:
  display:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
    fontSize: "clamp(2.4rem, 7vw, 5.5rem)"
    fontWeight: 700
    lineHeight: 1
  headline:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
    fontSize: "clamp(2.5rem, 5vw, 4rem)"
    fontWeight: 700
    lineHeight: 1
  title:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.625
  label:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.333
    letterSpacing: "0.1em"
rounded:
  sm: "4px"
  lg: "8px"
  xl: "12px"
  2xl: "16px"
  full: "9999px"
spacing:
  frame: "12px"
  grid-gap: "16px"
  card: "20px"
  card-wide: "24px"
  section-x: "24px"
  section-x-wide: "48px"
components:
  nav-pill:
    backgroundColor: "{colors.nav-pill}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.full}"
    padding: "4px"
  nav-item-active:
    backgroundColor: "{colors.terracotta-frame}"
    textColor: "{colors.ink-on-frame}"
    rounded: "{rounded.full}"
    padding: "6px 16px"
  button-outline:
    textColor: "{colors.ink-on-frame}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
  button-outline-hover:
    backgroundColor: "{colors.ink-on-frame}"
    textColor: "{colors.text-primary}"
  card-stat:
    backgroundColor: "{colors.window-black}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.xl}"
    padding: "{spacing.card-wide}"
  card-project:
    backgroundColor: "{colors.card-surface}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.xl}"
    padding: "{spacing.card}"
  tag:
    backgroundColor: "{colors.raised-surface}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
  contact-link:
    backgroundColor: "{colors.card-surface}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.xl}"
    padding: "12px 24px"
---

<!-- BASELINE RECORD. This documents the site as it stood at commit 60361e8 (July 2026), captured before the "Riyan's world" revamp so the old system is on file. It describes what exists, drift included. It is not the direction for new work and will be replaced when the new world is committed. Descriptive names below are proposals awaiting Riyan's confirmation. -->

# Design System: Riyan Maknojia Portfolio (pre-revamp baseline)

## Overview

**Creative North Star: "The Terminal in a Terracotta Frame"**

The site is one fixed screen. A warm terracotta frame holds a rounded, near-black window, and everything of substance happens inside that window: six full-height panels you page through, with faint rivers of binary drifting behind the text. The whole site speaks in monospace, section labels read like paths and prompts (`~/riyan $`, `01 / about`), and the only bright notes are terracotta for emphasis and a mint green borrowed from a terminal theme.

It is dense in voice and sparse in layout: a lot of empty black, small gray text, and a few very large numbers and headlines. The personality on offer is "developer", stated through genre conventions (terminal, prompt, monospace, status badges) more than through anything particular to its author.

Two older systems coexist with it and are part of the honest record. The `/projects` and `/skills` routes still use an earlier terminal-emulator design (window chrome with traffic lights, a Catppuccin-style syntax palette, YAML-formatted content). A third, editorial "field notes" direction exists only as unwired components and a mockup in `design/`.

**Key Characteristics:**
- One typeface role for everything: monospace, from 12px labels to an 88px headline.
- Two-tone structure: terracotta outside, black inside. The frame is the brand color; the window is the content.
- A single viewport that never scrolls as a document. Content moves inside the window, snapping panel to panel on desktop.
- Ambient motion only: a slow binary drift on canvas and one bouncing arrow.
- Hierarchy by size and brightness, with very dim secondary text.

## Colors

A warm terracotta against near-black, with a mint terminal green as the working accent and a ladder of grays doing most of the text.

### Primary
- **Terracotta Frame** (`terracotta-frame`): the page background around the window, the active item in the navigation pill, section kickers, the italic phrase in the hero headline, stat units, and the short vertical rules in the About list. It is the only color that appears both outside and inside the window.

### Secondary
- **Mint Signal** (`mint-signal`): the prompt line, the active side dot, the small rule in stat cards, hover borders, labels in the skill detail panel, and the binary drift itself (at 3 to 10% opacity).

### Tertiary
- **Status Blue, Mauve and Yellow** (`status-blue`, `status-mauve`, `status-yellow`): project status badges only (deployed, research, award), each used as text with a 25% border and a 6% fill of itself. Together with the mint they come from the Catppuccin Mocha terminal palette.

### Neutral
- **Ink on Frame** (`ink-on-frame`): text and outlines that sit on terracotta.
- **Frame Muted** (`frame-muted`): the "CS Student" line under the name. 2.5:1 against the frame.
- **Nav Pill** (`nav-pill`): the navigation container, at 80% opacity.
- **Window Black** (`window-black`): the window and the stat cards.
- **Card Surface / Raised Surface** (`card-surface`, `raised-surface`): project cards, contact links; selected skill tile and tech tags.
- **Hairline / Divider** (`hairline`, `divider`): card borders and thin vertical dividers.
- **Text Primary / Body / Muted / Dim / Faint**: white for headings and values, then four descending grays. Only the first two pass 4.5:1 on the window; Muted is about 3.3:1, Dim 2.6:1, Faint 2.0:1.

### Named Rules
**The Two Rooms Rule.** Terracotta is the outside, black is the inside. Terracotta comes indoors only as small type and thin rules, never as a filled surface.

**The Brand-Color Exception.** Skill icons keep each technology's own brand color. They are the only place the palette is suspended, and on that panel they outnumber the system colors.

## Typography

**Display Font:** system monospace (Menlo on macOS, Consolas on Windows)
**Body Font:** the same
**Label/Mono Font:** the same

**Character:** One voice at every size. Geist Mono is declared and preloaded, but every text element also carries the framework's `font-mono` utility, which resolves to the operating system's monospace, so Geist Mono never paints a glyph and the site looks different on each platform.

### Hierarchy
- **Display** (700, `clamp(2.4rem, 7vw, 5.5rem)`, line-height 1): the hero statement. One per site.
- **Headline** (700, `clamp(2.5rem, 5vw, 4rem)`, line-height 1): "Get in touch." and the large stat figures (which run up to 5rem).
- **Title** (700, 0.875 to 1rem): project names, achievement titles, the selected skill.
- **Body** (400, 0.875rem, line-height 1.625): descriptions and values. Card descriptions drop to 0.75rem.
- **Label** (400, 0.75rem, 0.1em tracking, uppercase): section kickers, field labels, organisation tags.

### Named Rules
**The One Voice Rule.** There is no second typeface. Contrast comes from size, weight and gray level alone.

## Layout

A fixed application shell. The body is locked to the viewport height with overflow hidden; a 12px terracotta margin surrounds a navigation row and the window, and the window fills what remains. Scrolling happens in an inner container, never on the document.

At 768px and up, the six panels are each exactly the window's height and the container uses mandatory vertical scroll snapping, with a pill navigation above and six dots on the right edge mirroring position. Arrow and Page keys move one panel. Below 768px the snapping is turned off, panels grow to their content, and the pill becomes a hamburger with a dropdown.

Content sits in centered columns of 48rem to 64rem with 24px side padding (48 to 64px on wide screens). Grids are two columns with a 16px gap. `md` (768px) is the only breakpoint doing real work.

The `/projects` and `/skills` routes inherit the locked body but have no inner scroller and no navigation, so anything below the fold on those pages cannot be reached.

## Elevation & Depth

Flat. Depth is tonal: terracotta, then black, then cards one step lighter than the window, separated by 1px hairlines. There are no shadows in the current home page. The navigation pill has a backdrop blur that has nothing behind it to blur.

### Shadow Vocabulary
- **Terminal window, legacy routes only** (`box-shadow: 0 0 0 1px rgba(166,227,161,0.04), 0 0 40px rgba(166,227,161,0.06), 0 25px 60px rgba(0,0,0,0.7)`): the earlier design's floating terminal, with a faint green glow.

## Shapes

Soft rectangles and full pills. The window takes the largest radius (16px), cards and link rows 12px, small badges and tech tags 4px, and navigation, chips and dots are fully round. Borders are always 1px. Nothing is clipped, angled or irregular.

## Components

### Buttons
- **Shape:** full pill (9999px).
- **Outline (Resume):** 1px ink border and ink text on terracotta, 4px 12px padding, 14px bold.
- **Hover / Focus:** fills with ink and flips to white text over 200ms. Focus uses the browser default ring.
- **Text links (LinkedIn, GitHub):** bold ink text with a trailing arrow, turning white on hover.

### Chips
- **Status badge:** 12px text in a status color, 4px radius, border and fill tinted from the same color.
- **Tech tag:** 12px muted text on the raised surface, 4px radius, no border.
- **Project chip (skills panel):** full pill, mint text at 67% on the card surface with a faint mint border.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** window black for stat cards, card surface for project cards.
- **Shadow Strategy:** none; see Elevation.
- **Border:** 1px hairline, shifting to mint (stat) or terracotta (project) at about 33% on hover, set from script.
- **Internal Padding:** 20px, 24px on wide screens.
- **Behavior:** cards rise 2 to 4px on hover. Project cards are whole-card links to a repository.

### Navigation
- **Desktop:** a dark pill of six text buttons; the active one becomes a terracotta pill with ink text. Six dots on the window's right edge repeat it, the active dot mint.
- **Mobile:** a three-bar toggle opening a dark rounded dropdown with the same six items and the three external links.
- **Legacy routes:** none.

### Stat Card (signature)
An organisation label and date across the top, one very large white figure with a small terracotta unit, a one-line caption, a short mint rule that widens on hover, then a title and two lines of description.

### Skill Picker
A grid of icon-only buttons in brand colors. Selecting one fills a detail panel beside it (below it on mobile) with experience, a note, where it was used and related projects.

### Binary Drift
Twelve rows of 0s and 1s on a canvas behind the window content, each row drifting left along a sine wave and redrawn 25 times a second in mint at very low opacity.

### Terminal Window (legacy)
Window chrome with three traffic-light dots and a path title, a faint scanline overlay, and content formatted as shell output or YAML in a syntax-highlight palette. Used only by `/projects` and `/skills`.

## Do's and Don'ts

These describe how the baseline system behaves when it is consistent with itself. They are a record, and none of them binds the revamp.

### Do:
- **Do** keep terracotta as the outside and black as the inside (The Two Rooms Rule).
- **Do** set everything in the single monospace voice and build hierarchy from size, weight and gray level.
- **Do** use 12px radii for cards and full pills for navigation and chips.
- **Do** reserve mint for signals of state and position: the prompt, the active dot, hover edges.

### Don't:
- **Don't** treat the gray ladder below Text Body as readable text. Muted, Dim and Faint all fall under 4.5:1 on the window.
- **Don't** read the `:root` custom properties in `globals.css` as the token source. Five of the twelve are never referenced and the home page uses literal hex values throughout.
- **Don't** assume Geist Mono is the rendered face. It is loaded and unused.
- **Don't** mistake the legacy terminal routes for part of the current system. They share the terracotta background and nothing else.
