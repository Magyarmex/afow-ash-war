# Cost Model

**Budget: 300 MXN total. Cost is the clock.**

## Rates (checked 2026-12-19)

| Model | Input / 1M | Cached input / 1M | Output / 1M | Notes |
|---|---:|---:|---:|---|
| DeepSeek V4.1 Flash 1214 (DeepInfra) | $0.098 | $0.003 | $0.294 | Shown as 51% off the list prices of $0.20 / $0.006 / $0.60 |
| GPT-6.3 Astra (OpenAI) | $8.00 | $0.40 | $40.00 | API rates; a ChatGPT plan may have no incremental token cost |

Conversion used: **18.18 MXN per USD**. Confirm the rate and any discount on your provider dashboard before treating a figure as final. Prices and discounts change.

Sources:
- <https://deepinfra.com/deepseek-ai/DeepSeek-V4.1-Flash-1214>
- <https://openai.com/api/pricing/>

## Budget envelopes

| Envelope | MXN |
|---|---:|
| Milestones M0–M9 | 250 |
| Reserve (GPT gate reviews + rework) | 50 |
| **Total** | **300** |

The milestone caps are in `docs/roadmap.json` and `ROADMAP.md`. The reserve is not a slush fund; a reserve spend must be recorded with a reason.

## Measurement

```bash
node scripts/cost-report.mjs
```

The script reads the current DSH session log (`session.v4.jsonl.zstd`), sums the `assistant/message` usage fields, and applies the DeepSeek rates above. It prints:

- calls,
- input tokens,
- output tokens,
- cached input tokens,
- total tokens,
- cost in USD and MXN.

Record the result in `docs/cost-ledger.json`. Use the session ID from `DSH_SESSION_ID`.

The first measured entry, for the concept and planning work, was:

| Field | Value |
|---|---:|
| Calls | 125 |
| Input tokens | 479,875 |
| Output tokens | 250,715 |
| Cached input tokens | 16,977,152 |
| Total tokens | 17,707,742 |
| Cost | **3.12 MXN** |

The M0 foundation, verification, and visual-reference title-screen revision brought the measured total to **6.05 MXN**. M1 implementation and verification brought it to **10.19 MXN**; M2 implementation, browser QA, and verification brought it to **18.63 MXN**; M3 implementation, browser QA, and verification brought it to **20.55 MXN**; M4 implementation, browser QA, and verification brought it to **21.55 MXN**; M5 implementation, browser QA, and verification brought it to **22.58 MXN**; M6 implementation, browser QA, and verification brought it to **24.52 MXN**; M7 implementation, browser QA, and verification brought it to **25.67 MXN**; M8 implementation, browser QA, and verification brought it to **27.10 MXN**; M9 implementation, QA, and verification brought it to **28.76 MXN**; the M10 red-team, sound, tutorial, and QA measurement brought it to **37.42 MXN**; M10 deployment verification brought it to **38.29 MXN**; the M11 music implementation and QA measurement brought it to **40.29 MXN**; M11 deployment verification brought it to **40.75 MXN**. The current total is always in `docs/cost-ledger.json`.

At these rates, the DeepSeek model bill is small; the **GPT-6.3 Astra oversight** is the expensive line. A single GPT review with 1M input tokens and 0.1M output tokens costs about $12 (about 218 MXN) at API rates. That is why GPT is limited to two small gate reviews and the 50 MXN reserve.

## Formula

```text
cost_usd = (input_tokens / 1,000,000) * 0.098
         + (output_tokens / 1,000,000) * 0.294
         + (cached_input_tokens / 1,000,000) * 0.003

cost_mxn = cost_usd * 18.18
```

## Guardrails

1. Record cost after each milestone. Do not wait until the end.
2. If a milestone reaches 80% of its cap, stop adding scope and finish the acceptance criteria.
3. If a milestone would exceed its cap, stop and report.
4. If the total remaining budget is below 60 MXN, stop and report.
5. GPT-6.3 Astra reviews: at most two (G1 and G3), at most 25 MXN each. Prefer an existing ChatGPT plan if the owner has one.
6. No paid assets, custom domains, or paid services. Use free tiers and procedural art.
7. The agent may choose a cheaper implementation when it meets the acceptance criteria.

## What the budget buys

At DeepSeek rates, 300 MXN is a very large token budget. The binding constraints are:

- **Verification time**, not token price.
- **GPT-6.3 Astra reviews**, which can consume the reserve quickly.
- **Scope discipline**: every feature must earn its place in the 1.0.

The plan's 1,000–2,000 agent-hours are effort, not a schedule. The only clock is the 300 MXN budget.

## Notes

- The 51% DeepSeek discount may end. If it does, the same work costs roughly twice as much, still well inside the budget.
- Cached input is billed separately and is the dominant token count. Keep context focused to reduce uncached input and output.
- The cost report measures the current session only. Subagent sessions, if used, must be measured separately and added to the ledger.
- A successful build or deploy is not a cost result. Record the measured numbers and the evidence.
