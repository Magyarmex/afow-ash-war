# AFOW: The Ash War — Release Candidate 1.2.0

**Release date:** 2026-12-20  
**Live site:** https://magyarmex.github.io/afow-ash-war/

## What this is

AFOW: The Ash War is an original, single-player browser strategy game set in an alternate 1983 and fought with the uneven, retrofuturistic systems of 2076–2096. The player leads one of three blocs through a seven-month global crisis, balancing conventional war, diplomacy, strategic deterrence, civil survival, and the Doomsday Clock.

This release combines the M10 red-team pass — a full audit of the engine, content, and interface, followed by fixes, regression tests, synthesized audio for every action, and a guided tutorial — with M11, a four-track background score.

## Highlights

- **48 regions, 3 playable blocs, and 1 neutral bloc.**
- **36 technologies, 18 events, and 61 encyclopedia entries across 8 sections (13,169 words).**
- **Four modes:** Historical Campaign, Alternate History, Sandbox with optional laboratory loadouts, and Observer.
- **Conventional war and diplomacy:** eight order types, regional industry, research, political capital, fortification, garrison, deployment, assault, and neutral influence.
- **Strategic layer:** warhead stocks, interception, escalation, Doomsday Clock pressure, nuclear winter, and civilization outcomes.
- **Endings:** A Peace Worth Keeping, The Cost of Victory, Victory in the Ashes, Midnight, Fragile Continuation, and Strategic Defeat.
- **Field Archive:** full-text search, section and classification filters, related-entry navigation, dossier seals, and archive links from regions, research projects, and events.
- **Ashworks Laboratory:** five fictional modular slots with four options each, eight presets, custom projects, save/copy/duplicate/delete, and Sandbox loadouts. The laboratory contains no real technical specifications or actionable design information.
- **Sound:** 35 synthesized cues covering navigation, every order type, event arrival and resolution, endings, research, allocation, laboratory actions, and tutorial progress, plus a four-track background score. Cues and music are on by default with independent toggles and persisted volumes.
- **Guided tutorial:** six steps covering the map, an order, research, allocation, ending a turn, and the ending/manual. Steps require the real action, and completion is persisted.
- **Field Manual:** quick start, mode reference, keyboard controls, display and audio settings, and the fiction notice.
- **Accessibility and polish:** keyboard-operable map with roving focus, dialog focus trapping, visible focus states, reduced-motion mode, mobile dossier scrolling, and a fixed mobile modal layout.
- **Onboarding:** a first-turn callout points new players to the Field Manual, and a separate tutorial entry is available from the title screen.

## Red-team changes

- **AI order parity:** each AI bloc gets at most one order per turn; the campaign, observer, and end-turn paths no longer double-resolve orders.
- **Economy and research:** removed the minimum-one allocation floor; opening a research project costs research reserve; industrial grant costs industry reserve; regional stability below 40 scales industrial and research base.
- **Regional pressure:** broad food, infrastructure, and stability failures now feed the global indicators.
- **Peace Battalion:** at 60 or more it blocks AI strategic strikes and cools escalation.
- **Endings:** decisive control is 30 regions; military victory needs at least 8 regions; zero territory is a strategic defeat; the unused Age of Ashes ending was removed.
- **Save validation:** phase/event consistency, ending shape, allocation sums, region owners, research IDs, clock/indicator ranges, flags, orders, and turn bounds are validated.
- **Events and content:** non-uniform alternate-history weights; unused flags removed; `neutral-bases` requires a neutral named state; The Quiet Catalog is Original AFOW; The Hotline is a new Historical entry; technology descriptions match their effects.
- **Interface:** title clock 11:30; Continue primary when a save exists; replace-save confirmation; all five title actions fit one row; disabled-order reasons; map arrow-key navigation; observer read-only navigation; lab dirty-load/close/delete confirmation; mobile fixed-modal transform fix.
- **Audio and tutorial:** 35 cues and a six-step tutorial, both covered by the new test and browser QA.

## Background score

M11 adds four tracks from the **Dark Sci-Fi Audio Pack** by **SRG774** on OpenGameArt:

- **“Sector”** — title and setup screen. Mysterious, slow ambient.
- **“Pulse”** — command room. Low, continuous rhythmic pulse.
- **“Urgent”** — high escalation or nuclear winter. Driving tension.
- **“Transmission”** — ending report. Cinematic, ominous release theme.

The pack is **CC0 1.0 Universal** (public domain dedication). No attribution is required; AFOW credits SRG774 in the Field Manual, `docs/CREDITS.md`, and `public/audio/CREDITS.txt`. The four MP3s were transcoded to 96 kbps / 44.1 kHz and loudness-normalized to about −18 LUFS for web delivery.

Music is scene-aware: it fades between tracks, loops, and waits for a user gesture when autoplay is refused. The Field Manual has independent **Background music** and **Synthesized sound** toggles plus separate volume sliders. The speaker button in any header mutes both cues and music.

## Verification evidence

- **Tests:** 118 Vitest tests across 21 files pass.
- **Build and lint:** production build passes; lint reports 0 warnings and 0 errors.
- **Content validation:** 4 blocs (3 playable), 48 regions, 36 technologies, 18 events, 61 codex entries, 8 codex sections, 13,169 codex words.
- **Headless campaign:** seed `AFOW-HEADLESS`, Atlantic Command, Alternate History, 30 turns, ending `peace-worth-keeping`; military 14%, civilization survival 81%, Doomsday 25 minutes, escalation 99%, state fingerprint `0a793e68`.
- **AI batch:** 100 AI-vs-AI campaigns complete with 0 failures (98 peace, 2 fragile); a 300-campaign sample completes with 0 failures (294 peace, 6 fragile). This is a first-choice policy sample, not a claim that players cannot reach other endings.
- **Browser QA:** the full six-step tutorial, order/research/allocation/end-turn/event flow, two-click end-turn confirmation, undo, unavailable-order reasons, dialog Escape and `?` guard, lab dirty-load/close flows, observer auto-run and pause under Help, keyboard map arrows, mobile dossier scroll, and mobile ending modal were exercised on the dev server and a production preview with no page errors.
- **Music QA:** the title loaded “Sector”, the command room switched to “Pulse”, an injected high-escalation save switched to “Urgent”, and an ended save switched to “Transmission”. The music toggle paused and resumed independently, the master speaker muted cues and music, and the music-volume slider updated the audio volume. The tracks were configured to loop and played without page errors.
- **Production preview:** the title, tutorial, map, order panel, and lazy-loaded research modal load from the production bundle.
- **M9 human playthrough:** the prior full 30-turn Atlantic Command campaign on seed `M9-HUMAN` reached A Peace Worth Keeping (military 28%, civilization survival 80%, resilient). M10 browser QA additionally drove an observer campaign to its ending and completed the tutorial.
- **CI and live verification:** CI run `50727045907` passed, including build, lint, 118 tests, content validation, headless run, and the 100-campaign batch. The live page references `index-CWlhgOjf.js` / `index-D70jFE-3.css`, matching the local production build; all four music files return HTTP 200 from GitHub Pages. A fresh live browser session verified title and command music, the Field Manual credit, and the independent music toggle without page errors.

## Known limits

- Single-player only. There are no accounts, multiplayer, or backend services.
- Progress is stored in the browser's local storage. Export/import functions exist in the engine, but the release UI is built around browser saves.
- The AI-vs-AI first-choice batch skews toward peace and fragile continuation. Event and AI balance are not exhaustively solved; a stronger player-policy bot is the next balance instrument.
- Population is narrative color, and not every regional field has a unique mechanic. Stability, food, infrastructure, industry, alignment, and garrison have real effects.
- Native `inert` is not used; dialogs use focus containment and ARIA modal semantics.
- Cues and music were verified by mapping, browser execution, tests, and live playback state, not by ear.
- All blocs, technologies, laboratory modules, events, and statistics are fictional game systems. No real weapon engineering, specifications, targeting data, or actionable design information is included.
- The roadmap's G1–G3 gates still call for the owner/GPT-6.3 Astra review. The automated evidence above does not replace that review.

## Repository

Source and issues: https://github.com/Magyarmex/afow-ash-war
