import { lazy, Suspense, useEffect, useState } from 'react'
import { GameSetup } from './components/GameSetup'
import { TitleScreen } from './components/TitleScreen'
import { WarRoom } from './components/WarRoom'
import { deleteSave, loadFromStorage, saveToStorage } from './engine/save'
import { createGame } from './engine/state'
import { isAudioCue, playCue, setMusicScene, unlockMusic, type MusicScene } from './ui/audio'
import {
  applyPreferences,
  defaultPreferences,
  loadPreferences,
  updatePreferences,
  type Preferences,
} from './ui/preferences'
import type {
  GameMode,
  GameState,
  PlayableBlocId,
  SandboxOverrides,
} from './engine/types'
import './App.css'
import './styles/game.css'

type Screen = 'title' | 'setup' | 'game' | 'live'

const HelpOverlay = lazy(() =>
  import('./components/HelpOverlay').then((module) => ({ default: module.HelpOverlay })),
)
const LiveWarRoom = lazy(() =>
  import('./components/LiveWarRoom').then((module) => ({ default: module.LiveWarRoom })),
)

function loadSavedOperation(): GameState | null {
  try {
    return loadFromStorage(window.localStorage)
  } catch {
    try {
      deleteSave(window.localStorage)
    } catch {
      // The browser may refuse storage entirely; the war room still works without autosave.
    }
    return null
  }
}

function App() {
  const [screen, setScreen] = useState<Screen>(() => {
    try {
      return new URLSearchParams(window.location.search).get('live') === '1' ? 'live' : 'title'
    } catch {
      return 'title'
    }
  })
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
      : screen === 'live'
        ? 'command'
        : !game
          ? 'none'
          : game.phase === 'ended'
            ? 'ending'
            : game.flags['nuclear-winter'] || game.clock.escalation >= 75
              ? 'tension'
              : 'command'

  useEffect(() => {
    setMusicScene(musicScene)
  }, [musicScene])

  useEffect(() => {
    const unlock = () => {
      unlockMusic()
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  useEffect(() => {
    document.title =
      screen === 'title'
        ? 'AFOW: The Ash War'
        : screen === 'setup'
          ? 'New Operation — AFOW: The Ash War'
          : screen === 'live'
            ? 'Live War Prototype — AFOW: The Ash War'
            : 'War Room — AFOW: The Ash War'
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

  const updateGame = (next: GameState) => {
    setGame(next)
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
  }) => {
    setTutorialRequested(false)
    updateGame(createGame(options))
    setGameKey((current) => current + 1)
    setScreen('game')
  }

  const continueOperation = () => {
    if (!savedGame) return
    setTutorialRequested(false)
    setGame(savedGame)
    setGameKey((current) => current + 1)
    setScreen('game')
  }

  const startTutorial = () => {
    updateGame(
      createGame({
        seed: 'AFOW-TUTORIAL',
        playerBloc: 'atlantic',
        mode: 'alternate',
      }),
    )
    setTutorialRequested(true)
    setGameKey((current) => current + 1)
    setScreen('game')
  }

  const exitLiveWar = () => {
    try {
      const url = new URL(window.location.href)
      url.searchParams.delete('live')
      window.history.replaceState({}, '', url)
    } catch {
      // The prototype can still return to the title when history is unavailable.
    }
    setScreen('title')
  }

  let content
  if (screen === 'live') {
    content = (
      <Suspense
        fallback={
          <div className="loading-overlay" role="status">
            Opening Live War prototype…
          </div>
        }
      >
        <LiveWarRoom
          onExit={exitLiveWar}
          preferences={preferences}
          onPreferencesChange={changePreferences}
        />
      </Suspense>
    )
  } else if (screen === 'game' && game) {
    content = (
      <WarRoom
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
        onOpenLiveWar={() => setScreen('live')}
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
