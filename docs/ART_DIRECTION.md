# Art Direction

> **The future, filed in 1983.**

AFOW is a **1983 command archive looking at 2076–2096 hardware**. The player is not in a 1980s war. The player is in an alternate 1983 whose civilization fields late-twenty-first-century systems, and the interface is the archive terminal that administers them.

The archive layer is paper, phosphor, ink, stamps, and analog instruments. The hardware layer is hard sci-fi: orbital platforms, fusion power, autonomous swarms, railguns, directed-energy defence, and advanced nuclear systems. The tension between the two is the visual identity.

## Command edition

The M13 cover uses a full-bleed print of a sentinel overlooking the burning capital. Preserve the dark area at the left for the title and playable menu. The ember orange action color, condensed type, bloc illustrations and ink surfaces carry through the operation briefing and map. Keep contested regions legible with counters and use text alongside faction colors. Earlier globe layouts below are historical references.

## Core principles

1. **The interface is archival, not futuristic.** CRT glow, vector maps, paper dossiers, magnetic tape, dot-matrix printouts, rubber stamps, handwritten annotations.
2. **The content is late-21st-century.** The schematics show 2076–2096 systems. Do not draw 1983 hardware and call it the future.
3. **One memorable element per screen.** The illustrated sentinel on the title screen; the map table in the war room; the dossier card in the encyclopedia; the drafting table in the lab.
4. **Muted surfaces, precise accents.** Most of the screen is ink, paper, and sage. Red is reserved for escalation, the Clock, and danger.
5. **Information is structural.** Rules, stamps, file numbers, and map graticules must mean something. No decorative chrome.
6. **No real flags or insignia.** Original bloc emblems, original system names, original art.

## Palette

| Token | Hex | Use |
|---|---|---|
| `--ink` | `#0d0f0d` | Background, deep space, terminal body |
| `--ink-2` | `#151815` | Panels, map table, raised surfaces |
| `--paper` | `#e7dfc8` | Dossiers, cards, primary text on dark |
| `--paper-2` | `#d6ccb2` | Paper edges, secondary fills |
| `--amber` | `#d49a3a` | CRT highlights, active controls, warnings |
| `--red` | `#b43b2c` | Doomsday Clock, escalation, critical alerts |
| `--red-deep` | `#7e241d` | Deep danger, stamps, midnight |
| `--sage` | `#7f9384` | Map land, neutral states, secondary data |
| `--blue` | `#4e6e8e` | Atlantic bloc accent |
| `--gold` | `#b88a3d` | Shanghai Pact accent |
| `--line` | `rgba(231,223,200,0.18)` | Hairlines, dividers, graticules |

The bloc colors are desaturated and archival. They are not neon team colors. The red clock is the only element allowed to feel urgent.

## Typography

- **Barlow Condensed** — the logo, poster titles, large display numerals. Use 600/700. Uppercase for the logo and poster lines; use sparingly.
- **Spectral** — lore, body, dossiers, headings. Use 400/500 for body, 600 for titles, 400 italic for annotations. Serif line length: 65–75 characters.
- **IBM Plex Mono** — telemetry, labels, file numbers, table data, terminal copy. Use 400/500. Avoid all-caps for long passages; use it for stamps and short codes only.
- Type scale: 12 / 14 / 16 / 20 / 28 / 44 / 72 / 112 px, with a fluid clamp on the title.
- Do not add a fourth typeface. Do not use a generic sans for the interface.

## Title screen

Composition: **poster-like cover — title left, globe right, command-center silhouette and feature strip at the bottom**.

- Background: ink, a red/orange horizon glow, a paper grain, and a very low-contrast scanline. No glowing gradient orbs.
- Top bar: `AFOW / STRATEGIC COMMAND` on the left; `ALTERNATE 1983 / 11:30` on the right. The `11:30` is the starting Doomsday Clock readout.
- Left: three bloc banners (Atlantic teal, Union red, Shanghai gold) with original emblems; the title **AFOW: The Ash War** in Barlow Condensed 700; the slogan **Win the war. Save the world.** in display caps with red rules; the secondary tagline *Victory is not survival.*; a one-line frame: "A turn-based geopolitical strategy game and interactive military encyclopedia."; and the primary operation control with an honest status line. `Continue Operation` is primary when a save exists; `New Operation` is secondary and requires confirmation before replacing a save.
- Right: an orthographic globe with cream land, dark ocean, a red/orange horizon, an orbital ring, and a satellite/station. It is the hero visual, not a flat map.
- Bottom: a command-center silhouette — three figures at a map table, monitors on either side, red/amber screen glow — behind a four-item feature strip: turn-based geopolitical strategy, interactive military encyclopedia, fictional WMD laboratory, civilization collapse & survival outcomes.
- The paper Doomsday Clock dossier is no longer the title-screen hero; the Clock remains a recurring motif in the top bar, HUD, and end report. Paper dossiers remain the material of the research and diplomacy screens.
- Motion: one page-load reveal (title and globe settle in), then stillness. Respect `prefers-reduced-motion`.

The full reference board is in `docs/reference/`. Use it for composition, density, and palette; replace real flags and insignia with original AFOW marks.

## War room

- The map is the table. A dark ink surface with muted land, fine graticules, and region nodes. Bloc control is shown by a thin colored rim and a small emblem, not a bright fill.
- The HUD is a narrow instrument strip: turn, industry, research, political capital, war exhaustion, Doomsday Clock. Use mono numerals.
- Region dossiers open as paper cards with a classification header, a small schematic, and a short paragraph.
- The order panel is a typed order sheet, not a SaaS form. Buttons are stamped or underlined, not pill-shaped.
- The right-hand panel uses two file-folder tabs, Orders and Dossier; the top navigation carries Research, Economy, Field Log, Field Archive, Laboratory, and Field Manual.

## Encyclopedia

- Each entry is a dossier card: file number, classification (historical / historically inspired / original AFOW), title, schematic, body, cross-links.
- Use a two-column layout on desktop: index/search on the left, dossier on the right.
- Cross-links look like archive references (`SEE FILE 07-ASH-14`), not blue web links.
- The codex is readable at narrow widths; the dossier stacks.

## WMD laboratory

- A drafting table: paper grid, component outlines, stamped labels, a live schematic preview.
- The lab is fictional and abstract. It edits game statistics and visual parts, not real technical data.
- Presets are filed as "projects"; custom projects can be copied and used in sandbox.
- Every project carries the in-game disclaimer: "Fictional system. No real specifications. Not a design document."

## Emblems and iconography

- Three original bloc emblems: Atlantic (blue), Union (red), Shanghai (gold). Use geometric, archival marks: a compass rose, a broken ring, a tiered gate, a signal tower. No real flags, real coats of arms, or real military insignia.
- System icons are schematic line drawings: orbital platform, warhead, radar, railgun, shelter, reactor. Use consistent stroke weight and no glow.
- The Doomsday Clock is a recurring motif: title, HUD, end report.

## Motion and audio

- Motion answers action: a panel opens, a card stamps, a turn resolves. Do not animate every card on scroll.
- One orchestrated title reveal. One turn-resolution sequence. One end-report reveal.
- Reduced motion: no transitions, no scanline animation, no parallax.
- Audio: 35 short synthesized cues for navigation, orders, events, endings, research, laboratory actions, and tutorial progress, plus a four-track CC0 background score for title, command, high-tension, and ending scenes. On by default at a modest volume; cues and music have independent controls. No external audio assets beyond the credited music pack.

## Do not

- Do not make it a 1983 Cold War game with 1980s hardware.
- Do not use cyberpunk neon, holographic glass, or generic dark-mode SaaS cards.
- Do not use real flags, real insignia, real weapon names for 2076 systems, or real technical specifications.
- Do not use all-caps labels on every section; reserve caps for stamps and codes.
- Do not use a bright green terminal as the whole identity. Phosphor is a material, not the palette.
- Do not use rounded cards, pill buttons, or drop shadows as the default hierarchy.
- Do not use stock photography or generated "cinematic" images. The art is procedural, diagrammatic, and typographic.

## Tech frame

The technology is 2076–2096 hard sci-fi, unevenly distributed. The 1983 frame is political and archival. See [TECH_TIMELINE.md](TECH_TIMELINE.md) for what that means for the tech tree, units, and codex.
