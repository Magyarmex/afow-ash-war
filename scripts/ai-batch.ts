import { runAiCampaign } from '../src/engine/ai'
import type { PlayableBlocId } from '../src/engine/types'

const count = Number(process.argv[2] ?? 20)
if (!Number.isInteger(count) || count < 1 || count > 500) {
  throw new Error('Usage: npm run batch -- <count 1..500>')
}

const blocs: PlayableBlocId[] = ['atlantic', 'union', 'shanghai']
const endings = new Map<string, number>()
let failures = 0
let shortest = Number.POSITIVE_INFINITY
let longest = 0

for (let index = 0; index < count; index++) {
  try {
    const state = runAiCampaign(`AFOW-BATCH-${index}`, blocs[index % blocs.length])
    const ending = state.ending?.id ?? 'missing-ending'
    endings.set(ending, (endings.get(ending) ?? 0) + 1)
    shortest = Math.min(shortest, state.turn)
    longest = Math.max(longest, state.turn)
  } catch (error) {
    failures++
    console.error(`Campaign ${index} failed:`, error)
  }
}

console.log(`AFOW AI-vs-AI batch: ${count} campaigns`)
console.log(`Endings: ${JSON.stringify(Object.fromEntries([...endings.entries()].sort()))}`)
console.log(`Turn range: ${shortest}..${longest}`)
console.log(`Failures: ${failures}`)

if (failures > 0) process.exitCode = 1
