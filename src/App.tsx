import { lazy, Suspense, useEffect, useState } from 'react'
import { GameSetup } from './components/GameSetup'
import { TitleScreen } from './components/TitleScreen'
import { WarRoom } from './components/WarRoom'
import { deleteSave, loadFromStorage, saveToStorage } from './engine/save'
import { createGame } from './engine/state'
import { playCue } from './ui/audio'
import { applyPreferences, loadPreferences } from './ui/preferences'
import type {
  GameMode,
  GameState,
  PlayableBlocId,
  SandboxOverrides,
} from './engine/types'
import './App.css'
import './styles/game.css'

type Screen = 'title' | 'setup' | 'game'

const HelpOverlay = lazy(() =>
  import('./components/HelpOverlay').then((module) => ({ default: module.HelpOverlay })),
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
  const [screen, setScreen] = useState<Screen>('title')
  const [game, setGame] = useState<GameState | null>(null)
  const [gameKey, setGameKey] = useState(0)
  const [savedGame, setSavedGame] = useState<GameState | null>(loadSavedOperation)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)

  useEffect(() => {
    try {
      applyPreferences(loadPreferences(window.localStorage))
    } catch {
      applyPreferences({ reducedMotion: false, sound: false })
    }
  }, [])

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
      event.preventDefault()
      setHelpOpen((current) => !current)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.closest('button, [role="button"]')) playCue('click')
    }
    window.addEventListener('click', onClick)
    return () => window.removeEventListener('click', onClick)
  }, [])

  const updateGame = (next: GameState) => {
    setGame(next)
    try {
      saveToStorage(window.localStorage, next)
      setSavedGame(next)
      setSaveError(null)
    } catch (caught) {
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
    updateGame(createGame(options))
    setGameKey((current) => current + 1)
    setScreen('game')
  }

  const continueOperation = () => {
    if (!savedGame) return
    setGame(savedGame)
    setGameKey((current) => current + 1)
    setScreen('game')
  }

  let content
  if (screen === 'game' && game) {
    content = (
      <WarRoom
        key={gameKey}
        game={game}
        onChange={updateGame}
        onExit={() => setScreen('title')}
        onNewOperation={() => setScreen('setup')}
        onOpenHelp={() => setHelpOpen(true)}
        saveError={saveError}
      />
    )
  } else if (screen === 'setup') {
    content = (
      <GameSetup
        onBack={() => setScreen('title')}
        onStart={startNewOperation}
        savedGame={savedGame}
        onContinue={continueOperation}
      />
    )
  } else {
    content = (
      <TitleScreen
        onNewOperation={() => setScreen('setup')}
        onContinue={continueOperation}
        savedGame={savedGame}
        onOpenHelp={() => setHelpOpen(true)}
      />
    )
  }

  return (
    <>
      {content}
      {helpOpen ? (
        <Suspense fallback={null}>
          <HelpOverlay onClose={() => setHelpOpen(false)} />
        </Suspense>
      ) : null}
    </>
  )
}

export default App
