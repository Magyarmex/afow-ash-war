import { validateContent } from '../src/data'

const result = validateContent()

if (!result.ok) {
  console.error('AFOW content validation failed:')
  for (const error of result.errors) {
    console.error(`- ${error}`)
  }
  process.exit(1)
}

console.log('AFOW content validation passed.')
console.log(`Blocs: ${result.counts.blocs} (${result.counts.playableBlocs} playable)`)
console.log(`Regions: ${result.counts.regions}`)
console.log(`Technologies: ${result.counts.techs}`)
console.log(`Events: ${result.counts.events}`)
console.log(`Codex entries: ${result.counts.codexEntries}`)
console.log(`Codex sections: ${result.counts.codexSections}`)
console.log(`Codex words: ${result.counts.codexWords}`)
