# Visual Reference Board

These images are the owner's visual references for AFOW: The Ash War. They are **reference only** — not shipped game assets, not final UI, and not a license to copy any third-party imagery. The game's actual emblems, flags, icons, and art must be original AFOW work.

The references were provided on 2026-12-19. They set the target for composition, density, palette, and screen layout.

## Files

| File | What it shows |
|---|---|
| [poster-cover.png](poster-cover.png) | Cover poster: three bloc banners, globe, command-center silhouettes, feature strip, "Win the war. Save the world." |
| [poster-victory.png](poster-victory.png) | Alternate poster: globe/orbit, ruined skyline, "Victory is not survival." |
| [ui-command-dark.png](ui-command-dark.png) | Dark strategic-command screen: world map, region dossier, available actions, global situation, "The Two Victories" |
| [ui-research-paper.png](ui-research-paper.png) | Paper research/encyclopedia screen: research tree, project list, technology catalog entry, metadata, active research |
| [ui-diplomacy-paper.png](ui-diplomacy-paper.png) | Paper strategic map/diplomacy screen: region 13 dossier, diplomatic decision, projected consequences |
| [ui-ashes-dark.png](ui-ashes-dark.png) | Dark Age of Ashes epilogue: reconstruction priorities, infrastructure status, projected outcome |

## What to take

### Composition and density

- The posters use a **layered, editorial composition**: title, emblems, globe, silhouettes, feature strip. They are not empty dark screens with one button.
- The UI mockups are **dense command instruments**: top bar, left navigation, central map/table, right dossier, bottom status. This matches the game's "war room" pillar.
- The title screen should feel like a cover, not a landing page. The main game screens should feel like instruments, not dashboards of cards.

### Palette

- Ink/charcoal, warm paper, cream, teal, red, gold, and a controlled orange-red glow.
- The teal is the Atlantic accent; red is the Union and escalation; gold is Shanghai.
- Red is reserved for the Doomsday Clock, escalation, stamps, and critical actions. Do not flood the screen with red.
- Paper screens use warm cream, ink, and thin rules; dark screens use teal-black, cream, and amber. Both are part of the same archive.

### Typography

- A **bold condensed display face** for the logo and large titles. The current title screen uses Spectral; the references show a heavy condensed sans. Add Barlow Condensed 700 for the logo/display and keep Spectral for lore/body, IBM Plex Mono for data.
- The references use all-caps for poster lines, stamps, and instrument labels. Use that sparingly in the game: display lines and codes can be caps; long body copy stays sentence case.
- The UI mockups use mono/technical labels for stats and serif/body for lore. Keep that split.

### The three blocs

- Each bloc has a banner/panel and an original emblem. The references use a compass-rose-like Atlantic mark, a red star/chevron Union mark, and a gold tiered-gate Shanghai mark.
- **Do not copy real NATO, Warsaw Pact, Soviet, or Chinese insignia.** Create original AFOW emblems in the same visual family: geometric, archival, cream-on-color, no real stars-and-wreaths or real flags.
- The game uses original bloc names in the plan: **Atlantic**, **Union**, **Shanghai Pact**. The UI may refer to "NATO" and "Warsaw Pact" as in-world terms, but the emblems and flags must be original.

### The globe and the command center

- The globe is the hero of the cover: orthographic world, cream land, dark ocean, red/orange horizon, orbital ring/satellite, red glow. It is not a flat map screenshot.
- The command center is a **silhouette**: three figures at a map table, monitors on either side, red/amber screen glow. It gives scale and human consequence without showing gore or real people.
- The title screen can use the globe and command center as background layers, with the title/emblems on top.

### The two victories

- The dark command screen's "The Two Victories" panel is the clearest expression of the game's thesis: **Civilization Survival** vs **Military Victory**. Use this framing in the title screen, end report, and codex.
- The tagline "Victory is not survival." is a strong secondary line. The primary slogan is "Win the war. Save the world."

### Screen layouts to adopt

- **Command screen:** top bar with tabs and turn/date; left navigation; map; right region dossier with tabs; bottom global situation/escalation/orbital/stability; bottom "Two Victories" panel.
- **Research/encyclopedia:** top bar; left mini-map/global situation/nav; research tree tabs; category/filter column; project list; central catalog entry with schematic and history; right metadata/abstract stats; bottom objectives/active research/civilization outlook.
- **Diplomacy/region:** top bar; map with numbered regions and legend; right diplomatic decision panel with situation, available actions, projected consequences, confirm; bottom region overview/development/key assets/objectives.
- **Age of Ashes:** top bar with mode tabs; "Year 0 — The Ashes"; left reconstruction nav; map with infrastructure/fallout status; right power/food/medical/industry; reconstruction priority; projected outcome; confirm plan; epilogue text.

These layouts are the target for M2 (command interface), M4 (strategic/collapse), M5 (modes/epilogue), M6 (encyclopedia), and M8 (polish). They are not all M0 work.

## What not to copy

- **Real flags and insignia.** The references show a US flag, a German flag, and NATO/Warsaw-style marks. The game must use original AFOW emblems and no real national flags. A region can have a fictional administrative mark instead.
- **Real-world weapon names and technical details.** The references show "Project Helios", "Kestrel-AX", "S-400M", "CDA-3", etc. Use original AFOW names for 2076–2096 systems; do not use real current-day system names for the future hardware.
- **Any watermark, logo, or artist signature** from the reference generation tool. Do not include them in game assets.
- **Exact layouts as a copy.** Use them as composition and density targets. The game's actual UI must be responsive, accessible, and built from our own components.

## Reference hygiene

- These images live in `docs/reference/` for design review. They are not imported by the Vite build and are not served by GitHub Pages.
- If the game later ships a public art book or press kit, review the reference images for third-party content before publishing.
- The in-game disclaimer remains: AFOW is a work of fiction. No real weapon specifications, no real technical data, no real targeting information. The laboratory is a game system, not a design tool.
