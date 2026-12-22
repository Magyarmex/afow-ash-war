import { lazy, Suspense, useEffect, useState } from 'react'
import { GameSetup } from './components/GameSetup'
import { TitleScreen } from './components/TitleScreen'
import { SAVE_KEY, loadFromStorage, saveToStorage } from './engine/save'
import { createGame } from './engine/state'
import { awardMissions } from './engine/missions'
import { isAudioCue, playCue, setMusicScene, unlockMusic, type MusicScene } from './ui/audio'
import {
  applyPreferences,
  defaultPreferences,
  loadPreferences,
  updatePreferences,
  type Preferences,
} from './ui/preferences'
import type { GameMode, GameState, PlayableBlocId, SandboxOverrides } from './engine/types'
import './App.css'
import './styles/game.css'
import './styles/edition.css'

type Screen = 'title' | 'setup' | 'game'

const HelpOverlay = lazy(() =>
  import('./components/HelpOverlay').then((module) => ({ default: module.HelpOverlay })),
)
const LiveCampaignRoom = lazy(() =>
  import('./components/LiveCampaignRoom').then((module) => ({
    default: module.LiveCampaignRoom,
  })),
)

function loadSavedOperation(): GameState | null {
  try {
    return loadFromStorage(window.localStorage)
  } catch {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY)
      if (raw) window.localStorage.setItem(SAVE_KEY + ':unreadable', raw)
    } catch {
      // The browser may refuse storage entirely; the war room still works without autosave.
    }
    return null
  }
}

function App() {
  const [screen, setScreen] = useState<Screen>('title')
  const [game, setGame] = useState<GameState | null>(null)
  const [gameKey, setGameKey] = useState(0)
  const [savedGame, setSavedGame] = useState<GameState | null>(loadSavedOperation)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [tutorialRequested, setTutorialRequested] = useState(false)
  const [preferences, setPreferences] = useState<Preferences>(() => {
    try {
      return loadPreferences(window.localStorage)
    } catch {
      return defaultPreferences()
    }
  })

  useEffect(() => {
    applyPreferences(preferences)
  }, [preferences])

  const musicScene: MusicScene =
    screen === 'title' || screen === 'setup'
      ? 'title'
      : !game
        ? 'none'
        : game.phase === 'ended'
          ? 'ending'
          : game.flags['nuclear-winter'] || game.clock.escalation >= 75
            ? 'tension'
            : Object.values(game.battles).some(
                  (b) => b.attackerBloc === game.playerBloc || b.defenderBloc === game.playerBloc,
                )
              ? 'battle'
              : 'command'

  useEffect(() => {
    setMusicScene(musicScene)
  }, [musicScene])

  useEffect(() => {
    // Touch activation can arrive on release, after pointerdown.
    const gestures = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']
    for (const event of gestures) window.addEventListener(event, unlockMusic, true)
    return () => {
      for (const event of gestures) window.removeEventListener(event, unlockMusic, true)
    }
  }, [])

  useEffect(() => {
    document.title =
      screen === 'title'
        ? 'AFOW: The Ash War'
        : screen === 'setup'
          ? 'New Operation — AFOW: The Ash War'
          : 'War Table — AFOW: The Ash War'
    const main = document.querySelector<HTMLElement>('main')
    if (main) {
      main.tabIndex = -1
      main.focus({ preventScroll: true })
    }
  }, [screen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '?' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (helpOpen) {
        event.preventDefault()
        setHelpOpen(false)
        playCue('back')
        return
      }
      if (document.querySelector('[role="dialog"]')) return
      event.preventDefault()
      setHelpOpen(true)
      playCue('help')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [helpOpen])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      const trigger = target?.closest<HTMLElement>('[data-cue], button, [role="button"]')
      if (!trigger || trigger.dataset.sound === 'none') return
      const cue = trigger.dataset.cue
      playCue(cue && isAudioCue(cue) ? cue : 'click')
    }
    const onChange = (event: Event) => {
      const target = event.target
      if (!(target instanceof HTMLElement)) return
      if (target instanceof HTMLSelectElement) {
        playCue('select')
      } else if (target instanceof HTMLInputElement && target.type === 'range') {
        playCue('slider')
      } else if (
        target instanceof HTMLInputElement &&
        ['text', 'search', 'number'].includes(target.type)
      ) {
        playCue('select')
      } else if (target instanceof HTMLTextAreaElement) {
        playCue('select')
      } else if (
        target instanceof HTMLInputElement &&
        (target.type === 'checkbox' || target.type === 'radio')
      ) {
        playCue('toggle')
      }
    }
    window.addEventListener('click', onClick)
    window.addEventListener('change', onChange)
    return () => {
      window.removeEventListener('click', onClick)
      window.removeEventListener('change', onChange)
    }
  }, [])

  const changePreferences = (patch: Partial<Preferences>) => {
    try {
      setPreferences(updatePreferences(window.localStorage, patch))
    } catch {
      setPreferences((current) => {
        const next = { ...current, ...patch }
        applyPreferences(next)
        return next
      })
    }
  }

  const updateGame = (state: GameState) => {
    const next = awardMissions(state)
    setGame(next)
    if (tutorialRequested && screen === 'game') return
    try {
      saveToStorage(window.localStorage, next)
      setSavedGame(next)
      setSaveError(null)
    } catch (caught) {
      playCue('error')
      setSaveError(
        caught instanceof Error ? caught.message : 'The browser refused to store the operation.',
      )
    }
  }

  const startNewOperation = (options: {
    seed: string
    playerBloc: PlayableBlocId
    mode: GameMode
    maxTurns?: number
    sandbox?: SandboxOverrides
    labProject?: string
    live?: boolean
  }) => {
    setTutorialRequested(false)
    updateGame(createGame({ ...options, live: true }))
    setGameKey((current) => current + 1)
    setScreen('game')
  }

  const continueOperation = () => {
    if (!savedGame) return
    setTutorialRequested(false)
    setGame({ ...savedGame, operational: { ...savedGame.operational, paused: true } })
    setGameKey((current) => current + 1)
    setScreen('game')
  }

  const startTutorial = () => {
    setSaveError(null)
    setGame(
      createGame({
        seed: 'AFOW-TUTORIAL',
        playerBloc: 'atlantic',
        mode: 'alternate',
        live: true,
      }),
    )
    setTutorialRequested(true)
    setGameKey((current) => current + 1)
    setScreen('game')
  }

  let content
  if (screen === 'game' && game) {
    content = (
      <Suspense
        fallback={
          <div className="loading-overlay" role="status">
            Opening the war room…
          </div>
        }
      >
        <LiveCampaignRoom
          key={gameKey}
          game={game}
          onChange={updateGame}
          onExit={() => {
            setTutorialRequested(false)
            setScreen('title')
          }}
          onNewOperation={() => setScreen('setup')}
          onOpenHelp={() => setHelpOpen(true)}
          saveError={saveError}
          preferences={preferences}
          onPreferencesChange={changePreferences}
          startTutorial={tutorialRequested}
          helpOpen={helpOpen}
        />
      </Suspense>
    )
  } else if (screen === 'setup') {
    content = (
      <GameSetup
        onBack={() => setScreen('title')}
        onStart={startNewOperation}
        savedGame={savedGame}
        onContinue={continueOperation}
        preferences={preferences}
        onPreferencesChange={changePreferences}
      />
    )
  } else {
    content = (
      <TitleScreen
        onNewOperation={() => setScreen('setup')}
        onContinue={continueOperation}
        savedGame={savedGame}
        onOpenHelp={() => setHelpOpen(true)}
        onStartTutorial={startTutorial}
        preferences={preferences}
        onPreferencesChange={changePreferences}
      />
    )
  }

  return (
    <>
      {content}
      {helpOpen ? (
        <Suspense
          fallback={
            <div className="loading-overlay" role="status">
              Opening Field Manual…
            </div>
          }
        >
          <HelpOverlay
            onClose={() => setHelpOpen(false)}
            preferences={preferences}
            onPreferencesChange={changePreferences}
          />
        </Suspense>
      ) : null}
    </>
  )
}

export default App
