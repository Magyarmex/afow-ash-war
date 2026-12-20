import { useState } from 'react'
import { GameSetup } from './components/GameSetup'
import { TitleScreen } from './components/TitleScreen'
import { WarRoom } from './components/WarRoom'
import { deleteSave, loadFromStorage, saveToStorage } from './engine/save'
import { createGame } from './engine/state'
import type {
  GameMode,
  GameState,
  PlayableBlocId,
  SandboxOverrides,
} from './engine/types'
import './App.css'
import './styles/game.css'

type Screen = 'title' | 'setup' | 'game'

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

  if (screen === 'game' && game) {
    return (
      <WarRoom
        key={gameKey}
        game={game}
        onChange={updateGame}
        onExit={() => setScreen('title')}
        onNewOperation={() => setScreen('setup')}
        saveError={saveError}
      />
    )
  }

  if (screen === 'setup') {
    return (
      <GameSetup
        onBack={() => setScreen('title')}
        onStart={startNewOperation}
        savedGame={savedGame}
        onContinue={continueOperation}
      />
    )
  }

  return (
    <TitleScreen
      onNewOperation={() => setScreen('setup')}
      onContinue={continueOperation}
      savedGame={savedGame}
    />
  )
}

export default App
