import { ArtAndMusic } from './ArtAndMusic'
import { lazy, Suspense, useState, useEffect, useSyncExternalStore } from 'react'
import type { GameState } from '../engine/types'
import { needsMusicGesture, subscribeMusic } from '../ui/audio'
import { blocName } from '../ui/format'
import type { Preferences } from '../ui/preferences'
import { Icon, Insignia } from './Icon'
import { SoundToggle } from './SoundToggle'
import { Modal } from './Modal'
import { Settings } from './Settings'
import { formatDoomsday } from '../ui/format'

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
  onStartTutorial: () => void
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
}

export function TitleScreen({
  onNewOperation,
  onContinue,
  savedGame,
  onOpenHelp,
  onStartTutorial,
  preferences,
  onPreferencesChange,
}: TitleScreenProps) {
  const waitingForMusic = useSyncExternalStore(subscribeMusic, needsMusicGesture)
  const [codexOpen, setCodexOpen] = useState(false)
  const [labOpen, setLabOpen] = useState(false)

  const [settings, setSettings] = useState(false)
  const [full, setFull] = useState(Boolean(document.fullscreenElement))
  const [fullError, setFullError] = useState(false)
  useEffect(() => {
    const sync = () => setFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  const [extras, setExtras] = useState(() => location.hash === '#extras')
  useEffect(() => {
    const sync = () => setExtras(location.hash === '#extras')
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  const toggleExtras = (open: boolean) => {
    history.replaceState(history.state, '', location.pathname + location.search + (open ? '#extras' : ''))
    setExtras(open)
  }
  const minutes = savedGame?.clock.doomsday ?? 30
  const actions = [
    ...(savedGame
      ? ([
          {
            name: savedGame.ending ? 'End report' : 'Continue operation',
            icon: 'resume',
            go: onContinue,
            cue: 'confirm',
          },
        ] as const)
      : []),
    { name: 'New operation', icon: 'flag', go: onNewOperation, cue: 'confirm' },
    { name: 'Guided tutorial', icon: 'guide', go: onStartTutorial, cue: 'tutorial-step' },
    { name: 'Field archive', icon: 'archive', go: () => setCodexOpen(true), cue: 'archive' },
    { name: 'Ashworks lab', icon: 'lab', go: () => setLabOpen(true), cue: 'archive' },
    { name: 'Field manual', icon: 'book', go: onOpenHelp, cue: 'help' },
  ] as const

  return (
    <main className="cover">
      <div className="embers" aria-hidden="true">
        {Array.from({ length: 38 }, (_, i) => (
          <i
            key={i}
            style={{
              left: 32 + ((i * 23) % 68) + '%',
              top: 68 + ((i * 13) % 36) + '%',
              animationDelay: -i * 1.7 + 's',
              animationDuration: 6 + (i % 7) + 's',
            }}
          />
        ))}
      </div>
      <header className="cover-head">
        <div className="wordmark">
          <Insignia />
          AFOW
        </div>
        <div className="cover-tools">
          {waitingForMusic && (
            <span className="music-hint" role="status">Tap or press a key for music</span>
          )}
          {fullError && <small role="alert">Fullscreen unavailable</small>}
          <SoundToggle
            compact
            preferences={preferences}
            onPreferencesChange={onPreferencesChange}
          />
          <button title="Settings" aria-label="Settings" onClick={() => setSettings(true)}>
            <Icon name="settings" />
          </button>
          {document.fullscreenEnabled && (
            <button
              title={full ? 'Exit fullscreen' : 'Fullscreen'}
              aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
              onClick={async () => {
                try {
                  if (full) await document.exitFullscreen()
                  else await document.documentElement.requestFullscreen()
                  setFullError(false)
                } catch {
                  setFullError(true)
                }
              }}
            >
              <Icon name={full ? 'shrink' : 'full'} />
            </button>
          )}
        </div>
      </header>
      <div className="cover-menu">
        <p className="cover-era">Alternate 1983</p>
        <h1 aria-label="AFOW: The Ash War">The Ash War</h1>
        <p className="cover-tag">Win the war. Save the world.</p>
        <nav aria-label="Main menu">
          {actions.map(({ name, icon, go, cue }, i) => (
            <button key={icon} data-cue={cue} onClick={go}>
              <Icon name={icon} />
              <span>
                {name}
                {icon === 'resume' && savedGame && (
                  <small>
                    {blocName(savedGame.playerBloc)} · Day {savedGame.operational.day}
                  </small>
                )}
              </span>
              <Icon name={i ? 'next' : 'arrow'} />
            </button>
          ))}
        </nav>
      </div>
      <footer className="cover-foot">
        <span>
          AFOW <b>/</b> V1.5.0
        </span>
        <button
          className="soundtrack-link"
          data-cue="select"
          onClick={() => toggleExtras(true)}
        >
          <svg viewBox="0 0 26 18" aria-hidden="true" stroke="currentColor" strokeWidth="2">
            <path d="M2 6v6m4-9v12m4-15v18m4-13v8m4-10v12m4-8v4" />
          </svg>
          Art &amp; Music
        </button>
        <div className="doom">
          <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor">
            <circle cx="24" cy="24" r="22" strokeWidth="1.5" />
            <circle cx="24" cy="24" r="18" strokeDasharray="1.5 7.925" strokeWidth="4" />
            <path d="M24 24V12" strokeWidth="2.5" transform={`rotate(${-minutes / 2} 24 24)`} />
            <path d="M24 24V7" strokeWidth="2" transform={`rotate(${-minutes * 6} 24 24)`} />
            <circle cx="24" cy="24" r="2" fill="currentColor" />
          </svg>
          <div>
            Doomsday clock<strong>{formatDoomsday(minutes)}</strong>
          </div>
        </div>
      </footer>
      {extras && (
        <ArtAndMusic
          preferences={preferences}
          onPreferencesChange={onPreferencesChange}
          onClose={() => toggleExtras(false)}
        />
      )}
      {settings && (
        <Modal title="Settings" onClose={() => setSettings(false)} className="modal--allocation">
          <Settings preferences={preferences} onPreferencesChange={onPreferencesChange} />
        </Modal>
      )}
      {codexOpen ? (
        <Suspense
          fallback={
            <div className="loading-overlay" role="status">
              Opening Field Archive…
            </div>
          }
        >
          <CodexOverlay onClose={() => setCodexOpen(false)} />
        </Suspense>
      ) : null}
      {labOpen ? (
        <Suspense
          fallback={
            <div className="loading-overlay" role="status">
              Opening Ashworks Laboratory…
            </div>
          }
        >
          <LaboratoryOverlay onClose={() => setLabOpen(false)} />
        </Suspense>
      ) : null}
    </main>
  )
}
