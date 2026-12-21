import { useEffect, useState } from 'react'
import type { GameState } from '../engine/types'
import { TUTORIAL_STEPS, tutorialBaseline, tutorialStepComplete } from '../ui/tutorial'

interface TutorialOverlayProps {
  game: GameState
  hidden: boolean
  onClose: () => void
  onOpenResearch: () => void
  onOpenEconomy: () => void
  onOpenManual: () => void
  onStation: (name: 'diplomacy' | 'design') => void
  onEndTurn: () => void
  onCloseOverlays: () => void
}

function prefersReducedMotion(): boolean {
  return document.documentElement.dataset.reducedMotion === 'true'
}

export function TutorialOverlay({
  game,
  hidden,
  onClose,
  onOpenResearch,
  onOpenEconomy,
  onOpenManual,
  onStation,
  onEndTurn,
  onCloseOverlays,
}: TutorialOverlayProps) {
  const [index, setIndex] = useState(0)
  const [baseline] = useState(() => tutorialBaseline(game))
  const step = TUTORIAL_STEPS[index] ?? TUTORIAL_STEPS[0]
  const complete = step ? tutorialStepComplete(step, game, baseline) : true
  const isLast = index === TUTORIAL_STEPS.length - 1

  useEffect(() => {
    let highlighted: Element | null = null
    const clear = () => {
      highlighted?.classList.remove('tutorial-highlight')
      highlighted = null
    }
    const update = () => {
      if (!step || hidden) return
      const next =
        step.targets
          .map((selector) => document.querySelector(selector))
          .find((element): element is Element => element !== null) ?? null
      if (next === highlighted) return
      clear()
      highlighted = next
      if (highlighted) {
        highlighted.classList.add('tutorial-highlight')
        highlighted.scrollIntoView({
          block: 'center',
          inline: 'center',
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        })
      }
    }
    const observer = new MutationObserver(update)
    observer.observe(document.body, { childList: true, subtree: true })
    update()
    return () => {
      observer.disconnect()
      clear()
    }
  }, [step, hidden])

  if (!step || hidden) return null

  const goNext = () => {
    onCloseOverlays()
    if (isLast) {
      onClose()
      return
    }
    setIndex((current) => Math.min(TUTORIAL_STEPS.length - 1, current + 1))
  }

  const goBack = () => {
    onCloseOverlays()
    setIndex((current) => Math.max(0, current - 1))
  }

  const runAction = () => {
    switch (step.action) {
      case 'research':
        onOpenResearch()
        break
      case 'economy':
        onOpenEconomy()
        break
      case 'design':
      case 'diplomacy':
        onStation(step.action)
        break
      case 'manual':
        onOpenManual()
        break
      case 'end-turn':
        onEndTurn()
        break
    }
  }

  return (
    <section data-step={step.id} className="tutorial-coach" aria-label="Guided tutorial" aria-live="polite">
      <header className="tutorial-coach__header">
        <div>
          <p className="section-kicker">
            Guided tutorial / {index + 1} of {TUTORIAL_STEPS.length}
          </p>
          <h2>{step.title}</h2>
        </div>
        <button type="button" className="tutorial-coach__close" data-cue="back" onClick={onClose}>
          Skip tutorial
        </button>
      </header>
      <p className="tutorial-coach__body">{step.body}</p>
      {step.action ? (
        <button
          type="button"
          className="stamp-button tutorial-coach__action"
          data-cue={
            step.action === 'end-turn' ? undefined : step.action === 'manual' ? 'help' : 'select'
          }
          data-sound={step.action === 'end-turn' ? 'none' : undefined}
          onClick={runAction}
        >
          {step.actionLabel}
        </button>
      ) : null}
      <p className={complete ? 'tutorial-coach__hint is-complete' : 'tutorial-coach__hint'}>
        {complete
          ? isLast
            ? 'Practice remains unsaved. Use Menu to start a campaign.'
            : 'Ready for the next step.'
          : step.hint}
      </p>
      <footer className="tutorial-coach__footer">
        <button
          type="button"
          className="stamp-button stamp-button--ghost"
          data-cue="back"
          onClick={goBack}
          disabled={index === 0}
        >
          Back
        </button>
        <div className="tutorial-coach__progress" aria-hidden="true">
          {TUTORIAL_STEPS.map((candidate, candidateIndex) => (
            <i key={candidate.id} className={candidateIndex <= index ? 'is-filled' : undefined} />
          ))}
        </div>
        <div className="tutorial-coach__next">
          {!complete ? (
            <button
              type="button"
              className="tutorial-coach__skip-step"
              data-cue="back"
              onClick={goNext}
            >
              Skip step
            </button>
          ) : null}
          <button
            type="button"
            className="stamp-button"
            data-cue={isLast ? 'tutorial-complete' : 'tutorial-step'}
            onClick={goNext}
            disabled={!complete}
          >
            {isLast ? 'Finish tutorial' : 'Next'}
          </button>
        </div>
      </footer>
    </section>
  )
}
