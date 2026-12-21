# AFOW: The Ash War — Build Plan

**Slogan:** *Win the war. Save the world.*
**Tagline:** *Victory is not survival.*

**Status:** approved and funded. M0–M11 implemented; M11 deployment verification pending. External gate reviews remain owner/Astra actions.
**Owner:** the project owner (budget, scope, gates) and the DeepSeek agent workflow (design, code, content, art, testing, deployment).
**Target:** a complete, original, single-player browser game hosted on GitHub Pages.
**Budget:** **300 MXN total** (250 MXN milestones + 50 MXN reserve). Cost is the clock; no human timelines.
**Tech frame:** alternate 1983 politics; 2076–2096 hard sci-fi hardware; 1983 archive interface.

## 1. What exists now

- The source concept: `quintanaJuego.docx`.
- The scale/cost/revenue review: `docs/ASSESSMENT.md`.
- The live repository: `Magyarmex/afow-ash-war` (public; populated in M0).
- The Vite + React + TypeScript scaffold, title screen, and GitHub Pages workflow.
- The cost-based roadmap and agent workflow: `ROADMAP.md`, `docs/roadmap.json`, `docs/AGENT_WORKFLOW.md`.
- A measured foundation spend of **3.12 MXN** for the concept, planning, and repo work. See `docs/cost-ledger.json`.

  | Envelope | MXN |
  |---|---:|
  | Milestones M0–M9 | 250 |
  | Reserve (GPT gate reviews + rework) | 50 |
  | **Total** | **300** |

## 2. What the game is

**AFOW: The Ash War** is a turn-based geopolitical strategy game and an interactive military-history encyclopedia. It is set in an alternate 1983 during the seven-month Ash War. The player runs one of three blocs — the Atlantic alliance, the Union, or the Shanghai Pact — and tries to win the war without destroying the civilization that depends on it.

The political frame is alternate 1983. The technology is retrofuturistic hard sci-fi, 50–70 years after 2026 (about 2076–2096), unevenly distributed. The interface is a 1983 command archive looking at that hardware. The 1983 frame is not a hardware level; the systems are late-twenty-first-century.

The design follows the document's central idea: **winning a war and preserving a civilization are distinct objectives.** The game is not a real-world prediction, a weapons simulator, or a clone of the Roblox reference. It is a work of fiction with its own interface, rules, and history.

### Design pillars

1. **The war room is the game.** The map, the situation reports, the clock, and the consequences are the interface. The player should feel like they are reading a classified archive and making decisions inside it.
2. **Every order has a cost.** Industry spent on missiles is industry not spent on the grid. A strike that wins a province may push the world closer to midnight.
3. **The encyclopedia is part of the game, not a wiki bolted on.** Codex entries explain the systems the player is using and the history they are changing.
4. **The ending is the point.** The game should be playable in one sitting (30 weekly turns, roughly 45–90 minutes) and end with a report that tells the player what they won and what they lost.
5. **Original and restrained.** No real weapon specifications, no real attack modeling, no real bio/chem agent design. Historical systems are labeled "historical" or "historically inspired"; AFOW systems are labeled "original."
6. **The future, filed in 1983.** The archive layer is paper, phosphor, stamps, and analog instruments; the hardware layer is orbital platforms, fusion power, autonomy, and directed energy. The contrast is the identity.

## 3. 1.0 scope

### Included

- **Three playable blocs:** Atlantic (US-led Western bloc), Union (Soviet-led bloc), Shanghai Pact (China-led bloc). Each has different starting strengths, tech modifiers, and doctrine.
- **Neutral states:** a set of regions that can be courted, pressured, or left alone. They can align with a bloc, resist, or collapse.
- **A world map of ~48 strategic regions**, rendered as a command-center map with adjacency, ownership, and status.
- **30 weekly turns** covering the seven-month Ash War.
- **Tech frame:** 2076–2096 hard sci-fi, unevenly distributed, viewed through a 1983 archive; no 1980s hardware regression.
- **Economy and industry:** production allocation, infrastructure, civil defense, food, and research.
- **Research:** four branches (conventional, nuclear/strategic, orbital, defense/civil) with ~36 technologies.
- **Conventional warfare:** deployment, fortification, attacks, and defense with abstract unit pools and region garrisons.
- **Strategic warfare:** warheads, delivery platforms, interception, orbital assets, retaliation, and the Doomsday Clock.
- **Diplomacy:** political capital, neutral alignment, diplomatic overtures, event-driven aid, and the Peace Battalion. Formal ceasefire offers were cut; peace is modeled through events and endings.
- **Events:** ~18 scripted and conditional events with choices.
- **Collapse simulation:** the six indicators from the document (electricity, food, medical capacity, trade, government stability, orbital infrastructure), nuclear winter, and a collapsed-civilization epilogue.
- **Modes:** Historical Campaign, Alternate History, Sandbox, and Observer. Age of Ashes is an epilogue label, not a fifth mode.
- **Encyclopedia:** 61 entries across eight sections, searchable and cross-linked, with procedural dossier art. The original 50–60 cap was raised by one to add a Historical entry.
- **WMD laboratory:** a fictional project editor with modular visual parts, abstract stats, save/copy, and sandbox integration.
- **Browser saves:** localStorage with versioned schema. Export/import functions exist in the engine; the release UI is built around browser saves.
- **Desktop-first UI** with keyboard access, reduced-motion support, and a responsive codex.

### Not in 1.0

- Real-time multiplayer, accounts, matchmaking, cloud saves, leaderboards, and anti-cheat. These need a backend and are a separate project.
- A full 150-nation simulation. The 48-region map is the 1.0 scope.
- A full modular visual editor for every weapon family. The lab has a small set of modular parts and presets.
- A full second game in Age of Ashes. The epilogue is a short reconstruction sequence, not a separate 30-turn campaign.
- Commissioned illustration, voice acting, and a full soundtrack. Art is procedural SVG/CSS; audio is minimal and synthesized.
- Real-world technical specifications or attack modeling.

## 4. Game design

### 4.1 Turn structure

Each turn is one week. A turn has five phases:

1. **Situation report.** Events, intelligence, and changes from the last turn.
2. **Home front.** Allocate industry to military production, infrastructure, civil defense, and research; choose the next research project.
3. **Diplomacy.** Spend political capital on neutral regions, ceasefire offers, or crisis responses.
4. **Orders.** Deploy units, fortify regions, plan conventional attacks, and prepare strategic strikes.
5. **End turn.** The AI blocs act, combat and strikes resolve, damage and collapse indicators update, the Doomsday Clock advances, and new events fire.

The player can undo orders before ending the turn. Resolution is deterministic given the seed and orders, so saves and replays are stable.

### 4.2 Map

- ~48 regions grouped into North America, South America, Europe, the Middle East and North Africa, sub-Saharan Africa, South Asia, East Asia, Southeast Asia/Oceania, and Russia/Central Asia.
- Each region has: owner, population, industry, food, infrastructure, stability, garrison, fortification, strategic value, and adjacency.
- The map shows landmass outlines, region nodes, ownership colors, and lines for adjacency. Selecting a region opens a dossier panel.
- The player's capital and core regions are marked. Neutral regions have their own alignment and can be contested.

### 4.3 Economy and industry

- Industry is produced by regions and allocated each turn.
- Production categories: conventional forces, strategic forces, infrastructure, civil defense, and research.
- Food, medical capacity, trade, and electricity are modeled as regional indicators that degrade under war and recover with investment.
- There is no complex supply-chain simulation. The numbers are abstract and tuned for decisions, not realism.

### 4.4 Research

Four branches:

- **Conventional:** autonomy, drones, railguns, hypersonic strike, advanced aerospace, naval, precision, and doctrine.
- **Strategic:** legacy fission and thermonuclear systems, advanced nuclear systems, hypersonic delivery, orbital strike, and command-and-control technologies.
- **Orbital:** launch and logistics, reconnaissance, communications, ASAT, orbital platforms, and space-based defense.
- **Defense/civil:** radar, interceptors, directed energy, shelters, medical response, grid repair, cyber, and food security.

Each technology has a cost, prerequisites, and a clear effect on the simulation. The codex links each technology to its entry.

### 4.5 Conventional warfare

- Each bloc has pools of army, air, and naval strength plus region garrisons.
- The player deploys strength to regions, fortifies them, and attacks adjacent enemy regions.
- Combat compares attacker strength, defender strength, fortification, terrain, and technology modifiers, with seeded randomness.
- Winning a battle flips the region and damages the garrison; losing costs units and may trigger a counterattack.
- Air and naval strength modify attacks and defense; they are not separate unit stacks.

### 4.6 Strategic layer

- **Warheads:** legacy fission and thermonuclear tiers plus advanced nuclear systems.
- **Delivery:** advanced bombers, hypersonic vehicles, ICBM/SLBM families, and orbital platforms.
- **Defense:** radar, interceptors, directed energy, hardened command, and shelters.
- **Orbital:** reconnaissance, communications, ASAT, and orbital strike assets.
- A strike targets a region and damages population, industry, infrastructure, and stability. Defense can intercept. Retaliation is likely.
- Strategic detonations, escalatory choices, and collapsing deterrence move the Doomsday Clock; not every conventional battle. At midnight, nuclear winter and the collapse sequence begin.
- Bio/chem programs are represented as abstract public-health and contamination crises, not as real agent design. They are rare, costly, and politically dangerous.

### 4.7 Diplomacy and events

- Neutral regions have alignment values. The player can spend political capital on aid, pressure, or propaganda; the AI does the same.
- At thresholds, a neutral region aligns with a bloc, becomes a satellite, or collapses.
- Formal ceasefire offers were cut from 1.0. Peace is modeled through events, the Peace Battalion, and the ending rules.
- Events are data-driven. The historical campaign uses fixed events; alternate history and sandbox use conditional events. Events can grant technologies, shift alignment, damage indicators, or offer choices with tradeoffs.

### 4.8 Collapse and Age of Ashes

- The six indicators start below 100 (electricity 80, food 78, medical 75, trade 78, government 72, orbital 61) and degrade from strikes, war duration, regional pressure, and decisions.
- At the end of the war, or when the Doomsday Clock reaches midnight, the game computes surviving population and capacity.
- The shipped epilogue is an outcome-specific paragraph, not the planned three-decision reconstruction sequence. The final report still separates war outcome from civilization survival.
- The final report is the game's thesis: war outcome versus civilization outcome.

### 4.9 Endings

Endings use two axes:

- **War outcome:** victory, negotiated peace, or defeat.
- **Civilization outcome:** intact, strained, or collapsed.

This produces endings such as:

- **The Cost of Victory** — you won, and there is still a country to govern.
- **Victory in the Ashes** — you won, and the victory is not worth what it cost.
- **A Peace Worth Keeping** — you did not win, but you preserved a future.
- **The Age of Ashes** — the war ended because there was nothing left to fight over.
- **Midnight** — mutual destruction.

### 4.10 Modes

| Mode | What it is | 1.0 |
|---|---|---|
| Historical Campaign | The canonical seven-month Ash War, three playable blocs, scripted events | Yes |
| Alternate History | The same start with divergence choices and open-ended events | Yes |
| Sandbox | Custom starting conditions, custom projects, no scripted campaign | Yes |
| Observer | AI plays all blocs; the player watches and receives a historical report | Yes |
| Age of Ashes | The post-war reconstruction epilogue | Yes |
| Multiplayer | Real-time or async human play | No — needs a backend; post-1.0 |

### 4.11 Encyclopedia

- Eight sections: Nations and Alliances; Conventional Warfare; Nuclear Programs; Orbital Warfare; Biological and Chemical Lore; Strategic and Civil Defense; The Seven Months; The Age of Ashes.
- 61 entries, each with a title, section, classification (historical / historically inspired / original AFOW), origin, introduction date, status, summary, body, abstract stats, related entries, and procedural dossier art.
- Entries describe the 2076–2096 systems; historical entries provide background, historically inspired entries bridge the two, and original AFOW entries are the main content.
- Search, section filters, classification filters, and cross-links from technologies, events, regions, and the lab.
- All entries are browsable. Campaign events mark entries as "filed" and surface them in context.

### 4.12 WMD laboratory

- A fictional asset editor, not a weapons-engineering tool.
- Fields: project designation, developer nation, technology classification, development status, visual design style, research cost, production capacity, maintenance, reliability, political approval, and effect tier.
- Modular visual parts: body, nose, wings/fins, emitter or payload housing, markings, and palette. The preview is a procedural SVG emblem.
- Save and copy a project configuration. In sandbox, a saved project appears as a researchable custom technology with abstract effects.
- Explicit in-game disclaimer: fictional systems, game balance only, no real specifications or instructions.

## 5. Technical architecture

### Stack

- **Vite + React + TypeScript.**
- **Map:** `d3-geo`, `topojson-client`, and `world-atlas` for a public-domain landmass outline; region nodes are projected from latitude/longitude.
- **State:** a pure TypeScript simulation engine, separate from React. UI reads state and dispatches orders.
- **Testing:** Vitest for the engine and content validation; a headless Node runner for AI-vs-AI balance simulations.
- **Styling:** custom CSS with design tokens; no UI framework.
- **Fonts:** IBM Plex Mono (data) and Spectral (lore), both OFL, bundled locally.
- **Hosting:** GitHub Pages, deployed by GitHub Actions from `main`.

### Module layout

```
src/
  engine/        state, rng, economy, research, combat, strategic, diplomacy,
                 collapse, events, ai, turn, save, endings
  data/          blocs, regions, techs, events, codex, projects, map
  ui/            screens, map, hud, panels, codex, lab, dialogs
  styles/        tokens, layout, components
tests/           engine, content validation, simulation
scripts/         headless balance runs
```

### Key rules

- The engine is a pure function: `simulateTurn(state, orders, rng) -> state`.
- Saves are versioned JSON. Export/import is available.
- Every content reference is validated at build/test time (a tech must exist, a codex link must resolve, an event must have valid effects).
- No backend, no accounts, no telemetry, no secrets.
- Vite `base` is `/afow-ash-war/`; the app uses internal state, not server routing.
- The map is SVG with ~48 nodes, so performance should be comfortable on desktop.

### Screen map

1. **Title / mode select** — game name, New Operation, Continue, Codex, Lab, How to Play.
2. **Setup** — mode, playable bloc, difficulty, optional sandbox overrides.
3. **War room** — map, HUD, turn and Doomsday clocks, tabs for Industry, Research, Diplomacy, Forces, Strategic, and Log.
4. **Situation report** — a start-of-turn modal with events and choices.
5. **Region dossier** — the selected region's stats, garrison, adjacency, and orders.
6. **Codex** — searchable list and entry view; reachable from the title and in-game.
7. **WMD lab** — project editor, live preview, presets, save/copy; reachable from the title and sandbox.
8. **End report** — war outcome, civilization outcome, indicators, epilogue decisions, final report, and export.

The visual reference board in `docs/reference/` shows the target density and layouts for these screens: dark strategic command, paper research/encyclopedia, paper diplomacy/region, and dark Age of Ashes epilogue. Use it for M2–M8; replace real flags and insignia with original AFOW marks.

### State model (M1 implementation)

```
GameState {
  version, seed, rngState, turn, maxTurns, phase, mode, playerBloc,
  blocs: Record<BlocId, BlocState>,
  regions: Record<RegionId, RegionState>,
  clock: { doomsday, escalation, warExhaustion, peaceBattalion },
  indicators: { electricity, food, medical, trade, government, orbital },
  events: { seen: EventId[], pending: EventId[], history: EventHistoryEntry[] },
  log: LogEntry[],
  ending: Ending | null,
  flags: Record<string, boolean>,
}
```

The concrete types live in `src/engine/types.ts`. Each `BlocState` carries resources, force pools, one current research project, the researched list, relations, and a five-way allocation. Each `RegionState` carries the region definition plus garrison, fortification, and alignment. The engine is pure TypeScript and never imports React; the UI will call engine functions and never own simulation rules.

## 6. Content plan

| Content | Target |
|---|---|
| Blocs | 3 |
| Regions | ~48 |
| Playable neutral states | 10–15 |
| Weekly turns | 30 |
| Technologies | ~36 |
| Events | ~18 |
| Codex entries | 50–60 |
| Codex words | 12,000–18,000 |
| WMD lab presets | 6–8 |
| Lab modular parts | 5 slots, 3–4 options each |
| Endings | 5–6 |

Content is generated in batches and validated by tests. The codex is written as structured TypeScript data, not hard-coded into components. The tone is archival and serious, with AFOW-specific names and a clear "fiction" label.

## 7. Art direction

See `docs/ART_DIRECTION.md` for the full system.

- **Mood:** a 1983 command archive looking at 2076–2096 hardware — ink and charcoal, warm paper panels, thin rules, maps, stamps, typewritten reports, a red clock.
- **Two layers:** the archive is 1983 (paper, CRT, analog, stamps); the hardware is late-21st-century hard sci-fi (orbital platforms, fusion, autonomy, directed energy).
- **Title screen:** a poster-like cover — three bloc banners, an orthographic globe with a red horizon, a command-center silhouette, and a feature strip. The Doomsday Clock remains a recurring motif.
- **Bloc colors:** Atlantic blue, Union red, Shanghai gold, neutral sage. Original emblems, not real flags or insignia.
- **Typography:** IBM Plex Mono for data and terminal copy; Spectral for lore, headings, and the slogan.
- **Map:** muted landmass, region nodes with ownership rims and status rings, adjacency lines, graticules, and a subtle scanline texture.
- **Codex:** dossier cards with procedural emblems, classification stamps, and schematic diagrams.
- **Lab:** a drafting table with modular SVG parts and a live preview.
- **Audio:** 35 short synthesized cues for navigation, orders, events, endings, research, laboratory actions, and tutorial progress, plus a four-track CC0 background score for title, command, high-tension, and ending scenes. Cues and music have independent toggles and volume controls.
- **Motion:** restrained; one orchestrated reveal per screen; respect `prefers-reduced-motion`.

## 8. Milestones — cost-based execution

The build is executed by the DeepSeek agent workflow in `docs/AGENT_WORKFLOW.md`. There are no human dates or durations. Each milestone has a cost cap, deliverables, and acceptance criteria in `ROADMAP.md` and `docs/roadmap.json`.

| ID | Milestone | Cap (MXN) |
|---|---|---:|
| M0 | Foundation, docs, live shell | 15 |
| M1 | Engine core and data model | 25 |
| M2 | Map and command interface | 30 |
| M3 | Conventional war, diplomacy, AI | 35 |
| M4 | Strategic layer and collapse | 35 |
| M5 | Modes and scenarios | 20 |
| M6 | Encyclopedia | 30 |
| M7 | WMD laboratory | 15 |
| M8 | Art, audio, polish, onboarding | 20 |
| M9 | Balance, QA, release | 25 |

The current measured spend and remaining budget are in `docs/cost-ledger.json`. The agent proceeds to the next eligible milestone when the current one passes its acceptance criteria. Gate reviews (G1 after M4, G3 after M9) are minimal and capped.

## 9. Testing and verification

- **Engine tests:** economy, research, combat, strikes, interception, collapse, endings, save/load.
- **Content validation:** every tech, event, codex entry, region, and project reference resolves; every event effect is valid.
- **Balance runs:** headless AI-vs-AI simulations across many seeds; check for stalemates, runaway snowballing, and Doomsday Clock pacing.
- **Browser smoke tests:** title → mode select → setup → play → end; codex search; lab save/copy; reload with save.
- **Accessibility:** keyboard navigation, focus states, color contrast, non-color cues, reduced motion, text scaling.
- **Deployment:** build, GitHub Actions, Pages URL, hard reload, and a final full playthrough on the live site.

## 10. Risks

| Risk | Mitigation |
|---|---|
| Scope creep | 1.0 scope and non-goals are explicit; multiplayer and full Age of Ashes are out |
| AI opponents feel dumb | AI is tested headlessly; difficulty levels; AI uses the same order system as the player |
| Balance collapses | Batch simulations and tunable data files; no hard-coded numbers in components |
| Content volume | Codex is batched; templates and validation; 61 entries is the shipped target |
| "Vibe-coded" quality drift | Engine/UI separation, tests, content validation, and a final human-style playtest |
| Art becomes a bottleneck | Procedural SVG/CSS, no commissioned assets, original emblems |
| Sensitivity and legal risk | Fictional framing, no real specs, abstract bio/chem, original art, in-game disclaimers |
| Save compatibility | Versioned schema and migrations from the first save implementation |
| Solo motivation | Milestones are small, visible, and deployed early; the vertical slice comes before content expansion |

## 11. Definition of done

The game is done when:

- The live GitHub Pages URL loads and plays without a backend.
- A player can choose a bloc, play the full 30-turn Ash War, and reach an ending.
- Conventional war, strategic warfare, diplomacy, research, economy, events, collapse, and the Doomsday Clock all affect the outcome.
- Historical Campaign, Alternate History, Sandbox, and Observer are selectable and functional. Age of Ashes is an epilogue label, not a mode.
- The encyclopedia has 61 searchable, cross-linked entries.
- The WMD lab can create, save, copy, and use a custom project in sandbox.
- Saves persist across reloads. Export/import functions exist in the engine; the release UI is built around browser saves.
- The game is keyboard-accessible, respects reduced motion, and holds up at desktop resolutions.
- The engine and content tests pass, and 100 headless AI-vs-AI runs complete without crashes.
- The game carries clear fiction disclaimers and contains no real weapon specifications or bio/chem design information.

## 12. Next step

M0–M11 are implemented: the repository is populated, the engine and content model are tested, the map/command interface is playable, conventional combat, diplomacy, and AI campaigns work, the strategic layer and collapse outcomes are implemented, all four modes run, the 61-entry Field Archive is available, the Ashworks Laboratory supports custom fictional projects and sandbox loadouts, the Field Manual, 35 audio cues, reduced motion, onboarding, the six-step tutorial, and the four-track CC0 background score are in place, and the M10 red-team pass fixed the audited engine, content, and interface issues. The measured spend through the M11 implementation and QA pass is **40.29 MXN**; see `docs/cost-ledger.json`.

After M0, the agent workflow continues through M1–M9 in order, subject to the cost caps and gates in `ROADMAP.md`. The owner can resume the DSH goal for automatic continuation; no further goal-by-goal approval is required unless a stop condition or gate decision is reached.

**What the owner provides:** the budget (already provided: 300 MXN), gate decisions at G1/G3 if requested, and optional playtest feedback. The agent makes the design and implementation decisions, verifies each milestone, and reports evidence.
