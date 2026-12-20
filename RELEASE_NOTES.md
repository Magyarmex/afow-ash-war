# AFOW: The Ash War — Release Candidate 1.0.0

**Release date:** 2026-12-20  
**Live site:** https://magyarmex.github.io/afow-ash-war/

## What this is

AFOW: The Ash War is an original, single-player browser strategy game set in an alternate 1983 and fought with the uneven, retrofuturistic systems of 2076–2096. The player leads one of three blocs through a seven-month global crisis, balancing conventional war, diplomacy, strategic deterrence, civil survival, and the Doomsday Clock.

The release candidate is complete: four campaign modes, a playable world map, conventional and strategic layers, civilization collapse and multiple endings, the Field Archive encyclopedia, the fictional Ashworks Laboratory, and the Field Manual.

## Highlights

- **48 regions, 3 playable blocs, and 1 neutral bloc.**
- **36 technologies, 18 events, and 60 encyclopedia entries across 8 sections (12,646 words).**
- **Four modes:** Historical Campaign, Alternate History, Sandbox with optional laboratory loadouts, and Observer.
- **Conventional war and diplomacy:** eight order types, regional industry, research, political capital, fortification, garrison, deployment, assault, and neutral influence.
- **Strategic layer:** warhead stocks, interception, escalation, Doomsday Clock pressure, nuclear winter, and civilization outcomes.
- **Endings:** military victory, a peace worth keeping, midnight collapse, and the Age of Ashes epilogue.
- **Field Archive:** full-text search, section and classification filters, related-entry navigation, dossier seals, and archive links from regions, research projects, and events.
- **Ashworks Laboratory:** five fictional modular slots with four options each, eight presets, custom projects, save/copy/duplicate/delete, and Sandbox loadouts. The laboratory contains no real technical specifications or actionable design information.
- **Field Manual:** quick start, mode reference, keyboard controls, display and audio settings, and the fiction notice.
- **Accessibility and polish:** keyboard-operable map and controls, dialog focus trapping, visible focus states, reduced-motion mode, and synthesized audio that is off by default.
- **Onboarding:** a dismissible first-turn callout points new players to the Field Manual.

## Verification evidence

- **Tests:** 97 Vitest tests across 19 files pass.
- **Build and lint:** production build passes; lint reports 0 warnings and 0 errors.
- **Content validation:** 4 blocs (3 playable), 48 regions, 36 technologies, 18 events, 60 codex entries, 8 codex sections, 12,646 codex words.
- **Headless campaign:** seed `AFOW-HEADLESS`, Atlantic Command, Alternate History, 30 turns, ending `peace-worth-keeping`; military 29%, civilization survival 82%, Doomsday 19 minutes, escalation 99%, state fingerprint `586e1210`.
- **AI batch:** 100 AI-vs-AI campaigns complete with 0 failures; a 300-campaign sample also completes with 0 failures.
- **Human playthrough:** Atlantic Command, Alternate History, seed `M9-HUMAN`, 30 turns played through the browser UI with orders and events; ending **A Peace Worth Keeping**, military 28%, civilization survival 80%, outcome **resilient**. The ending modal and return-to-title flow were verified.
- **Balance fix:** AI strategic-strike targeting was corrected so late, high-escalation AI campaigns can actually use the strategic layer; a regression test covers the behavior.
- **Save compatibility:** tests cover M1 order-counter saves, M2 alignment saves, M3 ending saves, M4 sandbox saves, older saves without a laboratory loadout, and current laboratory-loadout round trips.
- **Layout checks:** title, setup, war room, Field Manual, Field Archive, and Ashworks Laboratory were checked at 1280×720 and 1920×1080 with no horizontal overflow.
- **Performance check:** deployed page measured about 541 ms DOMContentLoaded and 672 ms first contentful paint on the QA machine; the main production bundle is 499.85 kB (160.61 kB gzip), with the Field Archive, laboratory, and Field Manual lazy-loaded.
- **Live verification:** the deployed GitHub Pages build is checked against the local production bundle after the final push.

## Known limits

- Single-player only. There are no accounts, multiplayer, or backend services.
- Progress is stored in the browser's local storage. Export/import functions exist in the engine, but the release UI is built around browser saves.
- Synthesized audio is intentionally minimal and off by default.
- All blocs, technologies, laboratory modules, events, and statistics are fictional game systems. No real weapon engineering, specifications, targeting data, or actionable design information is included.
- The roadmap's final G3 gate calls for an external GPT-6.3 Astra review and owner spot check. That external review is not part of the automated release evidence above.

## Repository

Source and issues: https://github.com/Magyarmex/afow-ash-war
