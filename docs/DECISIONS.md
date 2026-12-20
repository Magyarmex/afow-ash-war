# Decisions

Decisions recorded here are settled. Agents should not re-litigate them unless the owner changes them.

| ID | Decision | Rationale |
|---|---|---|
| D-001 | Primary slogan: **Win the war. Save the world.** Secondary tagline: **Victory is not survival.** | The visual references use both lines. The pair captures the central distinction between military victory and civilization survival. |
| D-002 | Political frame: alternate 1983. Technological frame: 2076–2096 hard sci-fi, unevenly distributed. Visual frame: a 1983 command archive. | The owner's direction: retrofuturistic hard sci-fi 50–70 years after 2026, viewed through a 1983 archive. The 1983 frame is not a hardware level. |
| D-003 | Total budget: **300 MXN**. Milestones: 250 MXN. Reserve: 50 MXN. | The owner's funding. Cost is the clock; no human timelines. |
| D-004 | Primary model: DeepSeek V4.1 Flash 1214. GPT-6.3 Astra only at G1 and G3, cap 25 MXN per review. | Cost discipline. GPT-6.3 Astra is the expensive line. |
| D-005 | Single-player 1.0. Multiplayer, accounts, and backend are out of scope. | The plan's 1.0 scope; static GitHub Pages. |
| D-006 | No paid assets, custom domain, or paid services. Original procedural art, open fonts, `github.io` URL. | Budget and originality. |
| D-007 | 30 weekly turns; 3 playable blocs; ~48 regions; ~36 techs; ~18 events; 50–60 codex entries; 5 modes; 5-slot lab. | The recommended 1.0 scope in `PLAN.md`. |
| D-008 | Pure TypeScript engine in `src/engine`; React UI; SVG map; localStorage saves. | Testable simulation, static deployment, no backend. |
| D-009 | No real weapon specifications, no real bio/chem design, no real targeting data. All systems fictional and abstract. | Safety and the source document's fiction. |
| D-010 | Original bloc emblems and system names. No real flags, insignia, or current-day weapon names for 2076 systems. | Originality and legal caution. |
| D-011 | The Doomsday Clock at 11:57 is a recurring motif (top bar, HUD, end report). The initial paper-dossier title-screen hero was superseded by the poster cover in D-016. | The Clock is the game's signature motif; paper archive + 2076 hardware. |
| D-012 | The codex classifies entries as Historical, Historically inspired, or Original AFOW. | Keeps the world's history legible and prevents fictional systems from being presented as real. |
| D-013 | GitHub Pages deploys from `main` via GitHub Actions. | Static hosting, no server. |
| D-014 | The repository is public; the original source docx is not included. | The plan and assessment summarize the source; the raw draft is the owner's unpublished material. |
| D-015 | The six owner-supplied visual references are stored in `docs/reference/` as reference only. | They set the target for composition, palette, density, and screen layouts. They are not shipped assets. |
| D-016 | The title screen is a poster-like cover: three bloc banners, globe, command-center silhouette, and feature strip. | The references show a layered cover, not a minimal landing page. The 1983 archive / 2076 hardware frame stays; the composition becomes richer. |
| D-017 | Real flags and real insignia in the references are not copied. The game uses original AFOW emblems and no real national flags. | Originality and legal caution. The references show a US flag, a German flag, and NATO/Warsaw-style marks; those are composition references only. |
| D-018 | M1 data scope: 3 playable blocs plus a neutral bloc, 48 regions (10 neutral), 36 technologies in four branches of nine, 18 events, and 58 codex entries. | The plan's 1.0 scope, validated by the M1 content test. |
| D-019 | Canonical six indicators: electricity, food, medical, trade, government, orbital. The references' Power/Food/Medical/Industry/Stability/Orbital labels are display aliases. | Matches the plan's state sketch and gives M4 one stable collapse set. |
| D-020 | Provisional two-victory ending matrix: Midnight at Doomsday 0; military victory share ≥55%; civilization survival ≥65% for a peace. The four main outcomes are Midnight, Victory in the Ashes, The Cost of Victory, and A Peace Worth Keeping; Fragile Continuation covers neither. Age of Ashes is an M5 epilogue mode. | The references' final report distinguishes military victory from civilization survival; the plan requires 5–6 endings. |
| D-021 | Save format version 1 with a pure `SaveStorage` adapter, export/import functions, and strict shape/version validation. The M2 UI will pass `localStorage`; the engine does not import the DOM. | The plan requires browser saves, and the engine must remain UI-free and testable. |
| D-022 | M1 headless policy: the player starts the first available technology, AI blocs follow a fixed branch priority, and events resolve with their first option. This is a deterministic smoke test, not a balance policy. | Gives a repeatable 30-turn run with a stable fingerprint; balance is an M3/M4 concern. |
| D-023 | M1 event effects apply `bloc` deltas to the player's bloc, `global` deltas to the clock/indicators, and `regions` deltas to named regions. | Keeps the M1 event model simple and testable; M3 diplomacy can extend it. |
| D-024 | M2 regional orders are fortify, industrial grant, civil defense, garrison draft, and diplomatic overture. The player has two order slots per turn; orders cost political capital. Each non-player bloc issues one deterministic eligible order per turn, prioritized by a fixed policy per bloc. | Gives M2 a playable command loop and visible AI activity without implementing M3 combat or diplomacy resolution. |
| D-025 | The world map uses Natural Earth projection from `world-atlas` and an explicit alternate-1983 mapping from countries to the 48 AFOW regions in `src/data/worldRegions.ts`. The map is a gameplay abstraction, not a claim about real alliances or borders. | The data set must render a coherent 48-region map while keeping the setting original and fictional. |
| D-026 | M1 saves without `ordersThisTurn` load with a normalized value of zero. The save version stays 1. | M2 adds a field to the save shape without breaking the M1 saves already stored in a player's browser. |
| D-027 | M3 conventional forces use the bloc `conventional` pool for deployment and air/naval support. A deploy order moves 2 strength from the pool into a region garrison. An assault requires 2 garrison in an owned staging region, commits 1 garrison, chooses the weakest adjacent rival region, and resolves with seeded RNG against terrain, fortification, and bloc defence. | Gives the conventional layer a clear logistical cost and a deterministic, testable combat model without real weapon detail. |
| D-028 | Neutral regions track per-bloc alignment. A diplomatic overture adds 5 alignment for the acting bloc; reaching 25 brings the region into that bloc and resets its alignments. Events that grant alignment apply to the player's bloc. The AI schedules diplomatic overtures every third turn. | Allows all three blocs to court neutrals independently and makes diplomacy observable in the campaign. |
| D-029 | A bloc controlling 34 of the 48 regions wins the conventional war outright. A rival's decisive control produces the `strategic-defeat` ending; the player's control flows into the existing military-victory outcomes. AI-vs-AI campaigns run every bloc through the same order policy and resolve events with the first choice. | Provides explicit win/lose conditions and a repeatable batch test for AI stability. |
| D-030 | M2 saves without per-bloc alignments load with the legacy player-facing value assigned to the player's bloc and zeroes for rivals; the legacy field is removed. The save version stays 1. | Preserves browser saves across the M3 alignment model. |

## Open questions

- M1 settled the region list, technology/event counts, indicator keys, save format, and provisional ending thresholds. M2–M4 can still tune the ending thresholds, AI policy, and event balance.
