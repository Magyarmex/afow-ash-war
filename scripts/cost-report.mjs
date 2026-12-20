// Read-only cost report for the current DSH session.
// Usage: node scripts/cost-report.mjs [session-id]
// Rates are the DeepInfra DeepSeek V4.1 Flash 1214 rates checked on 2026-12-19.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { zstdDecompressSync } from 'node:zlib';

const ROOT =
  process.env.DSH_SESSIONS_ROOT ??
  'C:/Users/Magya/.dsh/sessions/--C-Users-Magya-Documents-deepseek-harness-default-workspace--';
const sessionId = process.argv[2] ?? process.env.DSH_SESSION_ID;
const MAGIC = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]);

const RATES = {
  inputUsdPerMillion: 0.098,
  outputUsdPerMillion: 0.294,
  cachedInputUsdPerMillion: 0.003,
  mxnPerUsd: 18.18,
};

function readEvents(sessionDir) {
  const file = join(sessionDir, 'session.v4.jsonl.zstd');
  const buffer = readFileSync(file);
  const offsets = [];
  let at = 0;
  while ((at = buffer.indexOf(MAGIC, at)) >= 0) {
    offsets.push(at);
    at += 4;
  }
  const chunks = [];
  for (let i = 0; i < offsets.length; i += 1) {
    const end = i + 1 < offsets.length ? offsets[i + 1] : buffer.length;
    try {
      chunks.push(zstdDecompressSync(buffer.subarray(offsets[i], end)).toString('utf8'));
    } catch {
      // A malformed tail frame is possible while the session is still being written.
    }
  }
  return chunks
    .join('')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

if (!sessionId) {
  console.error('Missing session id. Pass one or set DSH_SESSION_ID.');
  process.exit(1);
}

const sessionDir = readdirSync(ROOT)
  .map((name) => join(ROOT, name))
  .find((dir) => {
    try {
      return statSync(join(dir, 'session.v4.jsonl.zstd')).isFile() && dir.endsWith(sessionId);
    } catch {
      return false;
    }
  });

if (!sessionDir) {
  console.error(`Session not found: ${sessionId}`);
  process.exit(1);
}

const events = readEvents(sessionDir);
const usage = { calls: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, totalTokens: 0 };
for (const event of events.filter((item) => item.type === 'assistant/message')) {
  const u = event.data?.usage;
  if (!u) continue;
  usage.calls += 1;
  usage.inputTokens += u.inputTokens ?? 0;
  usage.outputTokens += u.outputTokens ?? 0;
  usage.cacheReadTokens += u.cacheReadTokens ?? 0;
  usage.totalTokens += u.totalTokens ?? 0;
}

const costUsd =
  (usage.inputTokens / 1_000_000) * RATES.inputUsdPerMillion +
  (usage.outputTokens / 1_000_000) * RATES.outputUsdPerMillion +
  (usage.cacheReadTokens / 1_000_000) * RATES.cachedInputUsdPerMillion;
const costMxn = costUsd * RATES.mxnPerUsd;

console.log(
  JSON.stringify(
    {
      sessionId,
      usage,
      rates: RATES,
      costUsd: Number(costUsd.toFixed(4)),
      costMxn: Number(costMxn.toFixed(2)),
    },
    null,
    2,
  ),
);
