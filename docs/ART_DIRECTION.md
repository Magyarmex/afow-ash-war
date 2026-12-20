# Art Direction

> **The future, filed in 1983.**

AFOW is a **1983 command archive looking at 2076–2096 hardware**. The player is not in a 1980s war. The player is in an alternate 1983 whose civilization fields late-twenty-first-century systems, and the interface is the archive terminal that administers them.

The archive layer is paper, phosphor, ink, stamps, and analog instruments. The hardware layer is hard sci-fi: orbital platforms, fusion power, autonomous swarms, railguns, directed-energy defence, and advanced nuclear systems. The tension between the two is the visual identity.

## Core principles

1. **The interface is archival, not futuristic.** CRT glow, vector maps, paper dossiers, magnetic tape, dot-matrix printouts, rubber stamps, handwritten annotations.
2. **The content is late-21st-century.** The schematics show 2076–2096 systems. Do not draw 1983 hardware and call it the future.
3. **One memorable element per screen.** The Doomsday Clock on the title screen; the map table in the war room; the dossier card in the encyclopedia; the drafting table in the lab.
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
| `--blue` | `#4e6e8e` | NATO bloc accent |
| `--gold` | `#b88a3d` | Shanghai Pact accent |
| `--line` | `rgba(231,223,200,0.18)` | Hairlines, dividers, graticules |

The bloc colors are desaturated and archival. They are not neon team colors. The red clock is the only element allowed to feel urgent.

## Typography

- **Spectral** — display, headings, lore, dossiers. Use 400/500 for body, 600 for titles, 400 italic for the slogan and annotations. Serif line length: 65–75 characters.
- **IBM Plex Mono** — telemetry, labels, file numbers, table data, terminal copy. Use 400/500. Avoid all-caps for long passages; use it for stamps and short codes only.
- Type scale: 12 / 14 / 16 / 20 / 28 / 44 / 72 / 112 px, with a fluid clamp on the title.
- Do not use a third typeface. Do not use a generic sans for the interface.

## Title screen

Composition: **title left, paper clock dossier right, faint world map behind**.

- Background: ink, a faint dotted world map in sage at 10–18% opacity, a paper grain, and a very low-contrast scanline. No glowing gradient orbs.
- Left: a small archive header (`AFOW / WAR ARCHIVE`), the title **The Ash War** in Spectral, the slogan *Win the war. Keep the world.*, and a one-line frame: "Alternate 1983. Late twenty-first-century hardware."
- Right: a cream paper dossier card, slightly rotated, with a red `CLASSIFIED` stamp and a large Doomsday Clock at **11:57**. The clock is the hero: thin tick marks, a red minute hand, a red arc for the last three minutes.
- Bottom: a primary `New Operation` control and a quiet status line. The control is honest: in the M0 shell it explains that the campaign module is not installed yet.
- Motion: one page-load reveal (title and card settle in), then stillness. Respect `prefers-reduced-motion`.

## War room

- The map is the table. A dark ink surface with muted land, fine graticules, and region nodes. Bloc control is shown by a thin colored rim and a small emblem, not a bright fill.
- The HUD is a narrow instrument strip: turn, industry, research, political capital, war exhaustion, Doomsday Clock. Use mono numerals.
- Region dossiers open as paper cards with a classification header, a small schematic, and a short paragraph.
- The order panel is a typed order sheet, not a SaaS form. Buttons are stamped or underlined, not pill-shaped.
- Tabs are file folders: Industry, Research, Diplomacy, Forces, Strategic, Log.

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

- Three original bloc emblems: NATO (blue), Warsaw (red), Shanghai (gold). Use geometric, archival marks: a compass rose, a broken ring, a tiered gate, a signal tower. No real flags, real coats of arms, or real military insignia.
- System icons are schematic line drawings: orbital platform, warhead, radar, railgun, shelter, reactor. Use consistent stroke weight and no glow.
- The Doomsday Clock is a recurring motif: title, HUD, end report.

## Motion and audio

- Motion answers action: a panel opens, a card stamps, a turn resolves. Do not animate every card on scroll.
- One orchestrated title reveal. One turn-resolution sequence. One end-report reveal.
- Reduced motion: no transitions, no scanline animation, no parallax.
- Audio: minimal synthesized clicks, stamps, teletype, and low drones. Off by default. No external music. The user can enable it.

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
