import { lazy, Suspense, useState } from 'react'
import type { GameState } from '../engine/types'
import { blocName } from '../ui/format'
import { BlocEmblems } from './BlocEmblems'
import { CommandCenter } from './CommandCenter'
import { FeatureStrip } from './FeatureStrip'
import { WarGlobe } from './WarGlobe'

const CodexOverlay = lazy(() =>
  import('./CodexOverlay').then((module) => ({ default: module.CodexOverlay })),
)
const LaboratoryOverlay = lazy(() =>
  import('./LaboratoryOverlay').then((module) => ({ default: module.LaboratoryOverlay })),
)

interface TitleScreenProps {
  onNewOperation: () => void
  onContinue: () => void
  savedGame: GameState | null
  onOpenHelp: () => void
}

export function TitleScreen({
  onNewOperation,
  onContinue,
  savedGame,
  onOpenHelp,
}: TitleScreenProps) {
  const [codexOpen, setCodexOpen] = useState(false)
  const [labOpen, setLabOpen] = useState(false)

  return (
    <main className="title-screen">
      <header className="title-bar">
        <span className="title-bar__mark">AFOW / Strategic Command</span>
        <span className="title-bar__meta">Alternate 1983 / 11:57</span>
      </header>

      <section className="title-screen__body">
        <div className="title-block">
          <BlocEmblems />

          <p className="title-block__kicker">Alternate 1983 / Seven-month global conflict</p>

          <h1 className="title-block__title" aria-label="AFOW: The Ash War">
            <span className="title-block__title-top">AFOW:</span>
            <span className="title-block__title-main">The Ash War</span>
          </h1>

          <p className="title-block__slogan">
            <span>Win the war. Save the world.</span>
          </p>

          <p className="title-block__tagline">Victory is not survival.</p>

          <p className="title-block__frame">
            A turn-based geopolitical strategy game and interactive military encyclopedia.
          </p>

          <div className="title-block__actions">
            <button type="button" className="operation-button" onClick={onNewOperation}>
              New Operation
            </button>
            {savedGame ? (
              <button
                type="button"
                className="operation-button operation-button--secondary"
                onClick={onContinue}
              >
                Continue Operation
              </button>
            ) : null}
            <button
              type="button"
              className="operation-button operation-button--secondary"
              onClick={() => setCodexOpen(true)}
            >
              Field Archive
            </button>
            <button
              type="button"
              className="operation-button operation-button--secondary"
              onClick={() => setLabOpen(true)}
            >
              Ashworks Lab
            </button>
            <button
              type="button"
              className="operation-button operation-button--secondary"
              onClick={onOpenHelp}
            >
              Field Manual
            </button>
          </div>
          <p className="title-screen__note" role="status" aria-live="polite">
            {savedGame
              ? `Saved operation: turn ${savedGame.turn} of ${savedGame.maxTurns}, ${blocName(savedGame.playerBloc)}. Stored in this browser.`
              : 'No saved operation in this browser. Open a new command to begin.'}
          </p>
        </div>

        <WarGlobe />
      </section>

      <CommandCenter />
      <FeatureStrip />
      {codexOpen ? (
        <Suspense fallback={null}>
          <CodexOverlay onClose={() => setCodexOpen(false)} />
        </Suspense>
      ) : null}
      {labOpen ? (
        <Suspense fallback={null}>
          <LaboratoryOverlay onClose={() => setLabOpen(false)} />
        </Suspense>
      ) : null}
    </main>
  )
}
