# AFOW Browser Game — Scale & Feasibility Review

**Reviewed:** 2026-12-19  
**Inputs:** `quintanaJuego.docx` (development concept, working draft dated 18 Dec 2026) and the Roblox reference in that document.

> **Historical note:** this assessment was written before the owner approved the build and the 300 MXN budget. It remains the scale, cost, and revenue background. The current plan is [PLAN.md](../PLAN.md); the current budget and execution rules are in [ROADMAP.md](../ROADMAP.md) and [COST_MODEL.md](COST_MODEL.md).

## 1. Verdict

The proposal is **not a minigame**. It is four products sharing one universe:

1. A geopolitical grand-strategy game (economy, research, diplomacy, conventional and strategic warfare).
2. An interactive military-history encyclopedia (six divisions, artwork, stats, lore).
3. A fictional weapons/asset editor (the "WMD laboratory").
4. A multiplayer strategy platform (six modes, including multiplayer and an observer mode).

**A single-player browser game on GitHub Pages is technically feasible.** GitHub Pages can host the client, saves can live in the browser, and the content can ship as static JSON/Markdown/assets. Nothing in the single-player design requires a server.

**A "fully-fledged" version as written is a serious indie project, not a short build.** The realistic order of magnitude for a complete single-player 1.0 is roughly **75–110 person-weeks** (about 1.5–2.5 years for one full-time experienced developer, or 10–14 months for a small team of 2–3 people working in parallel). The full document, with every "could" treated as a requirement, is larger still: **120–200+ person-weeks**.

**Multiplayer at the reference game's scale is not possible on GitHub Pages alone.** It needs an authoritative backend, accounts, matchmaking, and ongoing operations. Treat it as a separate phase and a separate architecture decision.

**Budget headline:** a mid-market contractor or small team for the recommended single-player 1.0 is roughly **$110k–260k**; the full proposal with multiplayer is **$300k–800k**. A self-build costs **$5k–35k in cash** (mostly art, audio, tools, domain), plus 18–30 months of your own time. Details in section 13.

**Vibe-coded:** about **$1k–5k in cash** (lean, with self-made art and writing), or **$9k–34k** with commissioned art/audio and a senior review, plus **1,000–2,000 hours** of your own time. Details in section 14.

The dominant risks are **scope, content volume, AI quality, and balance** — not the web technology.

## 2. What the document actually proposes

| Component | What it implies | Scale |
|---|---|---|
| 1983 alternate-history setting | Three blocs, neutral nations, a seven-month war, canonical lore, "pre-Gaian" history | Worldbuilding + research + writing |
| Province-level strategy map | Territory ownership, population, industry, adjacency, units, borders | 150–400 provinces for a world map; more if many nations are playable |
| Core economy and industry | Production, resources, research capacity, infrastructure | Medium simulation |
| Research and technology | Tech tree across conventional, nuclear, orbital, bio, chemical, strategic defence | 100–250 tech/equipment records |
| Conventional warfare | Armies, aircraft, navies, autonomous systems, combat resolution | Medium–large |
| Strategic warfare | Nuclear families, deterrence, orbital systems, ASAT, defence/interception, escalation | Large; the heart of the game |
| Diplomacy | Alliances, truces, pressure, alignment of neutrals, AI opponents | Large, mostly because of AI |
| Collapse simulation | Electricity, food, medical, trade, government stability, orbital infrastructure; nuclear winter; Age of Ashes | Medium simulation + second management layer |
| Custom WMD lab | Modular visual designs, abstract stats, save/copy configurations | Medium; becomes large if the visual editor is truly modular |
| Six game modes | Historical campaign, alternate history, sandbox, multiplayer, Age of Ashes, observer | Multiplicative in UI, rules, testing |
| Interactive encyclopedia | Nations, alliances, equipment, programs, orbital, bio/chem lore, defence, the war, Age of Ashes | A second content product |

The document is a **concept**, not a specification. It deliberately leaves open the political map, country roster, progression, combat model, victory conditions, and exact mechanics. Those are the right things to leave open at this stage, but they are also where most of the work lives.

## 3. Reference benchmark

The Roblox share link could not be resolved externally: it redirects to `ro.blox.com` and returns HTTP 404 without an authenticated Roblox session. Opened in the user's logged-in Edge session, it resolves to the same experience named in the document — the Spanish title **"Armagedón ☢️ Guerra nuclear mundial"**, which is ARMAGEDDON: Nuclear World War. The named reference is live:

**ARMAGEDDON ☢️ Nuclear World War** — [Roblox page](https://www.roblox.com/games/127410745520437/ARMAGEDDON-Nuclear-World-War)

| Metric (at review) | Value |
|---|---|
| Creator | "your games library" (group) |
| Genre | Strategy |
| Created | 2025-12-20 |
| Last updated | 2026-12-15 |
| Visits | ~3.19 million |
| Favorites | 24,841 |
| Up / down votes | 5,242 / 2,323 (~69% positive) |
| Concurrent players at fetch | 843 |
| Max players | 100 |

Its description confirms: real-time territory strategy for up to 100 commanders, research from tactical warheads to ICBMs/MIRVs/orbital strikes, SAMs/radar/ABM/lasers, alliances and truces, public/team/watch/private matches, and a Doomsday Clock/nuclear-winter mutual-destruction ending.

**Implication:** the reference is a live-service multiplayer strategy game, not a small single-player game. AFOW should not try to match its 100-player real-time feature set on static hosting. The differentiators in the document — the encyclopedia, the alternate-history lore, the collapse narrative, the fictional lab — are the right place to invest. The document's insistence on an original interface, progression and rules is also the correct legal and design posture.

## 4. Scale in numbers

These are planning estimates, not commitments.

| Dimension | Modest 1.0 | Full proposal |
|---|---|---|
| Playable nations | 3 blocs + 6–10 neutral states | 30–50, possibly all ~150 states |
| Map provinces | 80–200 | 300–600+ |
| Encyclopedia entries | 40–60 | 120–200 |
| Codex words | 15,000–30,000 | 45,000–80,000 |
| Tech/unit/weapon records | 80–150 | 200–400 |
| Game modes | Campaign, sandbox, observer | All six, including full Age of Ashes |
| Art | Icons, flags, silhouettes, UI | Entry illustrations, modular lab parts, more UI |
| Multiplayer | None | Real-time or async, accounts, sync, moderation |

**Content volume is easy to underestimate.** 150 entries at 400 words each is a 60,000-word book, before metadata, fact-checking, cross-links, and artwork. Even iconographic art (one or two SVGs per entry) adds hundreds of hours; commissioned illustrations multiply that.

The code is also substantial: a stateful simulation, a province map, multiple interacting systems, several dense UI panels, save/load with versioning, AI, and a codex. A full implementation is plausibly **tens of thousands of lines** of TypeScript plus a large data set. The exact count matters less than the shape: this is an engine plus a content library, not a single-page toy.

## 5. The GitHub Pages constraint

GitHub Pages is **static hosting**. It serves HTML/CSS/JS/assets over HTTPS. It does not run server code, databases, authentication, matchmaking, or scheduled jobs.

What this means in practice:

- **Fine for single-player.** Game logic runs in the browser; saves go to IndexedDB/localStorage; content ships as static files.
- **Not fine for multiplayer, accounts, cloud saves, leaderboards, or server-authoritative anti-cheat** without an external backend.
- GitHub's published-site limits are roughly 1 GB per site, 100 GB/month of soft bandwidth, and 10 builds/hour. Individual large files and asset bundles should be kept small. On the Free plan, Pages requires a public repository.
- There are no custom server headers, no runtime environment variables, and no secrets. Never put a future multiplayer secret in the repo.
- A single-page app needs a hash router or a `404.html` fallback, and Vite must be configured for the project-page base path (`/<repo>/`).

Useful capabilities that **do** work on Pages: service workers/PWA for offline play, IndexedDB, WebAssembly, Web Workers, Web Audio, and static JSON/Markdown content.

**If multiplayer is a hard requirement from day one**, the project needs a backend (WebSocket server or BaaS such as Supabase/Firebase/PartyKit, or WebRTC with signaling and TURN). That is a different project with monthly costs, security work, privacy obligations, and live operations. A turn-based async mode would be far cheaper than the reference game's 100-player real-time mode.

## 6. What it takes: workstreams and effort

Estimates below are for a **recommended single-player 1.0** (3 blocs, 80–200 provinces, 40–60 codex entries, campaign + sandbox + observer, collapse epilogue, preset lab, no multiplayer). They assume an experienced generalist developer using AI coding assistance, desktop-first, English-only, and no commissioned illustration. Multiply calendar time by roughly 1.5–2× for a first-time game developer.

| Workstream | Person-weeks | Notes |
|---|---:|---|
| Design lock, data schema, content pipeline | 3–4 | Scope, state model, save schema, codex schema |
| Engine: tick, state, events, saves, determinism | 6–8 | Determinism enables replays, testing, observer mode |
| Map, provinces, rendering, interaction | 4–6 | SVG/Canvas; zoom, pan, selection, labels |
| Economy, industry, population | 4–5 | Production chains can be abstract |
| Research and technology tree | 3–4 | Effects must be data-driven |
| Conventional military and combat | 5–8 | Unit abstractions, combat resolution, orders |
| Strategic/nuclear/orbital/defence layer | 5–8 | Warheads, delivery, interception, escalation |
| Diplomacy and strategic AI | 8–12 | The long pole; make-or-break for single-player |
| Collapse simulation / Age of Ashes epilogue | 3–5 | Full Age of Ashes mode would be larger |
| Modes and scenarios | 4–6 | Campaign, sandbox, observer; alternate history can emerge from sandbox |
| WMD lab (presets + stats) | 2–3 | Full modular visual editor is a separate art/UI project |
| Codex system and UI | 3–4 | Search, filters, cross-links, in-game references |
| Codex content (40–60 entries) | 4–6 | Writing and editing, parallel with code |
| UI/UX shell, onboarding, tutorial, accessibility | 8–10 | Dense strategy UI is a large share of the work |
| QA, balance, performance, cross-browser | 8–10 | Includes headless AI-vs-AI balance runs |
| CI/CD and Pages deployment | 1–2 | GitHub Actions, base path, smoke tests |
| Art and audio | 4–10 | Icons, flags, silhouettes, UI, a small music/SFX set |
| **Total** | **~75–110** | Plus project management and playtesting time |

**What the full document adds:**

- More nations and provinces: +10–20 person-weeks.
- All six modes, including a full Age of Ashes management game: +10–20.
- A genuinely modular WMD visual lab: +6–15 (much of it art/UI).
- 120–200 codex entries and more illustration: +10–30.
- Multiplayer initial build: +30–60 person-weeks, plus backend hosting and ongoing operations.
- Localization, mobile-specific UX, mod support, and community tooling: additional.

**Calendar, as a rough guide:**

- Codex-first static site: 2–4 weeks.
- Playable vertical slice: 12–20 weeks solo full-time.
- Recommended single-player 1.0: ~18–30 months solo; ~10–14 months with 2–3 people.
- Full proposal with multiplayer: a multi-year small-team project, plus live-service costs.

## 7. Recommended scope

The fastest way to find out whether this is a good game is to build the smallest version that proves the core loop, then expand. A sensible ladder:

### Tier 0 — Encyclopedia first (2–4 weeks)
A static, searchable compendium: 20–30 entries, faction pages, a world map, cross-links, and a data schema. Deploy to GitHub Pages immediately. This is not a detour: the encyclopedia is already the game's content database, and this step validates the schema, the writing voice, and the art direction at low risk.

### Tier 1 — Playable vertical slice (12–20 weeks solo)
One scenario, the canonical seven-month Ash War. Three playable blocs. 80–200 provinces (or a regional map). The full core loop: industry, research, diplomacy, conventional and strategic forces, defence/interception, Doomsday Clock, a collapse epilogue. One or two competent AI opponents. Save/load. 30–40 codex entries linked to the systems they describe. Deployed to Pages. **Stop/go decision:** is the loop fun for 30+ minutes? Does the AI create plausible pressure? Does the collapse ending feel earned?

### Tier 2 — Single-player 1.0 (add ~6–10 months solo)
More content and nations, sandbox and observer modes, alternate history as an emergent sandbox, tutorial, accessibility, performance work, balance, localization if needed, and a content-complete codex. Defer the full Age of Ashes mode (use an epilogue), the full modular lab (use presets + stats), all-countries playability, and multiplayer.

### Tier 3 — Multiplayer and expansion
Only after 1.0 proves the loop. Choose async/turn-based first if possible; it is dramatically cheaper than real-time 100-player matches. Add a backend, accounts, moderation, and operations. Add the full Age of Ashes mode, full lab, mod support, and additional scenarios.

**What to cut from the first release:** real-time 100-player multiplayer, every nation playable, the full visual weapon editor, the full Age of Ashes management mode, and full illustration for every codex entry. None of these is needed to prove the concept.

## 8. Recommended technical approach

- **Stack:** Vite + TypeScript. React or Svelte for the UI. PixiJS or plain Canvas for the map (avoid hundreds of DOM nodes for provinces). Zod or similar for data validation.
- **Simulation:** deterministic, fixed-tick simulation in a Web Worker; seeded RNG; command/event log. This makes saves, replays, observer mode, headless balance runs, and a future async multiplayer far easier.
- **Data-driven content:** nations, provinces, techs, units, weapons, events, and codex entries as versioned JSON/TS with build-time schema validation. Keep codex text in Markdown or structured JSON; never hard-code content into components.
- **Saves:** IndexedDB with a versioned schema and migrations; export/import JSON so players can back up or share scenarios.
- **Routing/deploy:** hash router or `404.html` fallback; GitHub Actions workflow that tests and publishes to Pages; verify the project base path early.
- **Testing:** unit tests for the simulation; a headless Node runner that plays hundreds of AI-vs-AI games for balance; Playwright smoke tests on the deployed site; save-migration tests.
- **Assets:** SVG/WebP, spritesheets, lazy loading, OFL/public-domain fonts and music; keep the initial bundle small.
- **Localization:** use message keys from the start if English and Spanish are both intended; retrofitting is expensive.
- **Platform priority:** desktop-first. A dense grand-strategy UI is painful on phones; make the codex responsive and defer full mobile play.
- **No backend for v1.** No accounts, no telemetry, no secrets. This avoids privacy and security obligations and keeps the project truly static.

## 9. Roadmap with exit criteria

| Phase | Duration | Exit criterion |
|---|---|---|
| 0. Scope lock | 1–2 weeks | A one-page 1.0 scope, non-goals, definition of done, and IP/ownership check |
| 1. Foundation | 3–5 weeks | Repo, CI, live Pages URL, data schema, 20 codex entries, map prototype, save system |
| 2. Vertical slice | 12–20 weeks | Playable seven-month scenario with AI, strategic layer, collapse ending, linked codex, save/load |
| 3. Playtest gate | 2–3 weeks | External players can finish a run; clear answers on fun, clarity, pacing, and AI |
| 4. Content and polish | 4–8 months | Content-complete 1.0, tutorial, accessibility pass, balance, performance, cross-browser QA |
| 5. Launch | 2–4 weeks | Public Pages site, release notes, known-issues list, feedback channel |
| 6. Expansion | Later | Multiplayer backend, full Age of Ashes, full lab, mod support |

## 10. Risks and mitigations

| Risk | Why it matters | Mitigation |
|---|---|---|
| Scope explosion | The document contains four products and many "coulds" | Lock a 1.0 scope; treat everything else as post-1.0 |
| Weak AI | Single-player strategy dies if opponents are passive or irrational | Invest early; headless AI-vs-AI tests; difficulty levels |
| Content volume | 100+ entries with art is a second project | Codex-first pipeline, templates, iconography, staged writing |
| Multiplayer vs static hosting | Pages cannot host the reference game's real-time model | Defer; prefer async if ever; separate backend decision |
| Balance | Nuclear escalation can dominate or never be used | Batch simulations, playtests, tunable data files |
| Sensitivity/legal | Real 1983 blocs, WMD themes, bio/chem fiction | Keep abstractions and disclaimers in-game; no real technical instructions; content warnings |
| IP ownership | AFOW lore, flags, fonts, music, reference game | Confirm ownership/licenses; public-domain/OFL assets; original UI and rules |
| Save/update compatibility | Long-lived strategy games need stable saves | Versioned schema and migrations from day one |
| Browser performance | Hundreds of provinces plus AI can stall the UI | Web Worker, Canvas, profiling, aggressive abstraction |
| Solo sustainability | Multi-year projects stall | Vertical slice first; milestone-based; consider collaborators |
| Undefined "fully-fledged" | The target can keep moving | Write explicit 1.0 acceptance criteria before building |

The document's own ethical discipline is a strength and should be preserved in the product: abstract mechanics, no real weapon engineering, explicit "fictional" framing, and refusal to canonize the 85% mortality figure. Put those disclaimers in the game's credits and codex, not only in the design document.

## 11. Decisions needed before building

1. Is 1.0 **single-player only**? (Recommended: yes.)
2. **Turn-based or pausable real-time?** Turn-based is simpler for AI, saves, testing, and future async multiplayer.
3. How many **playable nations** at 1.0? (Recommended: three blocs plus a handful of neutrals.)
4. **Encyclopedia-first or game-first?** (Recommended: build the codex foundation first, then the slice.)
5. What is the **art direction and budget**? Icons/procedural art versus commissioned illustration changes the timeline substantially.
6. **Languages** at launch?
7. Is the **AFOW lore** fully owned by the project? What is the relationship to the Roblox reference and its creators?
8. What does **success** mean: a fun strategy game, a lore showcase, audience growth, or a portfolio piece?
9. Is multiplayer a **launch requirement** or a later expansion? If launch, the architecture and budget change now.

## 12. Suggested next step

Do not start by building all six modes. Start with the two things that de-risk everything else:

1. **A one-page 1.0 scope** with explicit non-goals and acceptance criteria.
2. **A repository scaffold** with Vite + TypeScript, the data schema, 20 seed codex entries, a province-map prototype, and a working GitHub Actions → Pages deployment.

Then build the vertical slice. The slice will produce much better estimates than any plan written before it.

## 13. Budget / price tag

These are planning ranges in **USD**, excluding taxes. They assume the recommended scope in section 7 and the person-week estimates in section 6. They also assume a 40-hour week and a blended contractor rate; hiring employees adds roughly 20–40% overhead.

At an illustrative **18 MXN/USD**, the mid-market ranges are roughly **MXN 2.0–4.7 million** for the recommended 1.0 and **MXN 5.4–14.4 million** for the full proposal. Check the current rate before using these.

**Rate assumptions:**

- Senior freelancer in Latin America or Eastern Europe: **$30–50/hour**.
- Senior freelancer in the US or Western Europe: **$60–120/hour**.
- Agency or studio: **$100–200/hour**.
- 2D icon or silhouette: **$100–500**; full illustration: **$300–1,000**.
- Music track: **$300–2,000**; SFX pack: **$50–300**.
- Lore/codex writing: **$0.10–0.25/word** if outsourced.

### 13.1 Recommended single-player 1.0

75–110 person-weeks is roughly **3,000–4,400 hours**.

| Build model | Cash budget | Notes |
|---|---:|---|
| Self-build, founder does code/design/writing, iconographic art | **$0–3,000** | Domain, tools, asset packs; optional art/audio commissions add $5k–35k |
| Mid-market contractor or 2–3 person team ($30–50/hour) | **$110,000–260,000** | Includes 20% contingency; art/audio inside the team |
| US/EU senior contractor ($60–100/hour) | **$220,000–530,000** | Same scope, higher blended rate |
| Agency ($120–200/hour) | **$430,000–1,050,000** | Adds project management, design overhead, and fixed-bid risk premium |

**Self-build vs vibe-coded:** the self-build row assumes a traditional solo build (18–30 months). Section 14 estimates the AI-assisted path, which compresses the calendar but still consumes 1,000–2,000 hours of your time.

**The founder's time is the hidden cost.** At a $40/hour opportunity cost, 3,000–4,400 hours is **$120k–176k** of your time even if cash outlay stays under $35k.

### 13.2 Other scope tiers

| Tier | Person-weeks | Hired, mid-market | Self-build cash |
|---|---:|---:|---:|
| Codex-first static site | 2–4 | **$3,000–12,000** | $0–1,000 |
| Playable vertical slice | 12–20 | **$20,000–60,000** | $1,000–8,000 |
| Recommended single-player 1.0 | 75–110 | **$110,000–260,000** | $5,000–35,000 |
| Full proposal + multiplayer | 150–260 | **$300,000–800,000** | $30,000–100,000+ |

The full proposal range covers 120–200 person-weeks of single-player work plus 30–60 person-weeks for the initial multiplayer build, plus more art and content. It excludes ongoing live operations.

### 13.3 Ongoing costs

| Item | Cost |
|---|---|
| GitHub Pages, public repo | **$0** |
| Custom domain | **$10–30/year** |
| Private repo with Pages (GitHub Pro) | **$4/month** |
| Development tools | **$0–50/month** |
| Multiplayer backend, early stage | **$20–500/month** (BaaS); more if real-time |
| Multiplayer backend at scale | **$1,000–5,000+/month** |
| Marketing/community | Optional, typically 5–15% of build cost |

### 13.4 If you meant the sale price

A GitHub Pages build is public and effectively unprotectable, so paid distribution would need itch.io, Steam, or a backend-gated build. A realistic one-time price for a niche premium browser strategy game is **$5–15**, or free with donations/Patreon.

To recoup a $150k build at a $10 net price, you would need roughly **15,000 sales**; at a $250k build, roughly **25,000 sales**. That is not a safe bet for a lore-heavy niche strategy game without an existing audience. Treat revenue as upside, not as the justification for building it.

## 14. Vibe-coded build and revenue

"Vibe coding" here means you direct AI agents (this harness and others) to write most of the code, tests, and first drafts, while you own the design, content, playtesting, and release.

### 14.1 What it changes

- AI can compress the engineering/design/QA portion of the recommended 1.0 by roughly **40–60%**, mostly in UI plumbing, data schema, simulation scaffolding, tests, and documentation.
- It does **not** remove design decisions, content writing and editing, art and audio, playtesting, balance, QA, legal/IP review, marketing, or backend operations.
- A no-human-review vibe-coded build is a **demo**, not a finished game. Budget a senior review for architecture, save format, and critical bugs.
- The main constraint becomes **your attention**, not code generation. You will spend most of your time deciding, testing, and fixing what the AI cannot judge.

### 14.2 Cost to you — recommended single-player 1.0

| Line | Lean (you do art/writing; free assets) | Mid (some commissions, paid tools, review) |
|---|---:|---:|
| AI/model and dev tools | $300–1,500 | $1,000–4,000 |
| Art and audio | $0–500 | $3,000–12,000 |
| Writing/editing | $0–500 | $1,000–4,000 |
| QA/playtesting | $0–500 | $500–2,500 |
| Domain/hosting | $10–50/year | $10–50/year |
| Senior architecture/QA review | $0–1,500 | $2,000–6,000 |
| **Cash total (with 20% contingency)** | **~$400–5,500** | **~$9,000–34,000** |

**Your time:** roughly **1,000–2,000 hours** for the recommended 1.0 — about 6–12 months full-time or 12–24 months at ~20 hours/week. At a $20/hour opportunity cost, that is **$20k–40k** of your time; at $40/hour, **$40k–80k**. The cash cost can be low while the time cost is not.

**Vertical slice:** ~200–400 hours, **$100–1,000** lean (or $1,000–5,000 with some commissioned art), 2–4 months part-time.

**Full proposal + multiplayer:** ~2,000–4,000 hours, **$3,000–15,000** lean cash, **$20,000–60,000** mid; backend **$20–500/month** early, more at scale. Multiplayer still needs a security review and live operations.

### 14.3 What you could charge

| Channel | Price | Notes |
|---|---:|---|
| GitHub Pages | **$0** | No payment layer; use it as demo, codex, and marketing |
| itch.io | **$7–12** one-time | Net roughly $6–11 after platform fee and payment processing; HTML5 or download |
| Steam | **$12–20** | $100 app fee, ~30% cut; needs a packaged build; more discoverability |
| Supporter edition | **$15–25** | Soundtrack, art book, codex PDF |
| Patreon / Ko-fi | **$3–10/month** or donations | Requires a devlog and an audience |
| Ads | — | $1–3 per 1,000 views; not recommended for this niche |

**Break-even:**

- Lean cash $1k–5k → roughly **150–700 sales** at $7–9 net.
- Mid cash $10k–30k → roughly **1,200–4,300 sales**.
- Counting your time at $20/hour adds roughly **2,500–5,000 sales**.
- Full proposal cash $20k–60k → roughly **2,500–7,000 sales**, before ongoing multiplayer costs.

**Scenarios:**

- 500 sales → ~$4k net: covers lean cash, not your time.
- 2,000 sales → ~$16k net: covers a mid build, not your time.
- 10,000 sales → ~$80k net: a good indie outcome; covers your time if the build stayed lean.
- 50,000+ → breakout; requires marketing and a community.
- Free + donations: 1–3% of players give $5–10; 10,000 players → $500–3,000. Patreon with 100 patrons at $5 → $500/month.

**The reference is not a revenue benchmark.** ARMAGEDDON has ~3.19M visits and 843 concurrent players on Roblox, but that is free-to-play with Roblox's built-in distribution and monetization. A GitHub Pages game has no store traffic. Do not extrapolate its numbers to a $10 web game.

### 14.4 Recommended monetization

- Free searchable codex + demo on GitHub Pages.
- Paid full game on itch.io at **$8–10** (or Steam at $12–15 later).
- GitHub Sponsors / Ko-fi / Patreon for devlogs and early builds.
- Supporter edition with soundtrack, art book, and codex PDF.
- No DRM, no ads; keep the source visible or accept that it can be copied.
- Budget **10–20%** of your time for community and marketing; without an audience, even a $1k build may not recoup.

**Bottom line:** the vibe-coded cash cost is small — **$1k–5k lean** — but the honest cost is **1,000–2,000 hours**. At $8–10, you need roughly **150–700 sales** to cover the lean cash and **2,500–5,000+** to pay yourself even a modest hourly rate. Price it at **$8–10**, launch on itch.io, and treat revenue as upside, not a salary.

If "charge" means delivering this for a client rather than selling the game, the earlier market rates still apply; AI-assisted delivery does not remove the QA and content risk. A realistic fixed bid for a 1.0 is **$30k–100k**, not $5k.

### 14.5 Model-specific estimate: DeepSeek V4.1 Flash 1214 + GPT-6.3 Astra

Checked against public pricing on 2026-12-19:

- **DeepSeek V4.1 Flash 1214** on DeepInfra: **$0.098 / 1M input tokens**, **$0.294 / 1M output tokens**, **$0.003 / 1M cached input tokens** (shown as 51% off the list prices of $0.20 / $0.60 / $0.006).
- **GPT-6.3 Astra** on OpenAI's pricing page: **$8.00 / 1M input tokens**, **$0.40 / 1M cached input tokens**, **$40.00 / 1M output tokens**. If you use it through an existing ChatGPT plan rather than the API, count the plan subscription instead of these token rates.

Using the token mix from a prior large DSH task as a unit (about 151.6M total tokens, 2.69M uncached input, 0.86M output, 148M cache reads), one such task costs roughly **$1** at these DeepSeek rates. A full 1.0 is likely **20–100 task-equivalents**, so:

| Line | Estimate |
|---|---:|
| DeepSeek V4.1 Flash 1214 usage | **$50–$300** |
| GPT-6.3 Astra oversight (5–10 review passes) | **$20–$100** |
| Tools, domain, contingency | **$30–$150** |
| **Total cash** | **$150–$500** (planning number: **$250**) |

The model bill is now the small part. The remaining cost is tools, domain, and the value of the 1,000–2,000 hours of agent work. The earlier lean range ($400–5,500) remains a safe upper bound if we later add commissions or a paid human review. Confirm the 51% discount and your actual provider billing before treating these as final; prices and discounts change.

## Verification notes

- `quintanaJuego.docx` is a ~42 KB Word document containing roughly 9,700 characters of text and no embedded images. Content was extracted with pandoc.
- The Roblox share URL redirects to `ro.blox.com` and returns HTTP 404 without a logged-in session. Opened in the user's logged-in Edge session on 2026-12-19, it resolved to the Roblox page titled "Armagedón ☢️ Guerra nuclear mundial" (the Spanish title of the same experience), confirming the share link's identity.
- The named reference game was verified through its public page and Roblox's public game API on 2026-12-19. Figures are point-in-time.
- Effort estimates are planning ranges based on the scope described in the document, not measured historical data. Re-estimate after the vertical slice.
- Vibe-coded cost and revenue figures in section 14 are planning ranges for AI-assisted development, not a fully autonomous build. They exclude taxes and the cost of your own time unless stated.
