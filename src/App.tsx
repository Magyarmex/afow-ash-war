import { useState } from 'react'
import { DoomsdayClock } from './components/DoomsdayClock'
import { WorldMapBackdrop } from './components/WorldMapBackdrop'
import './App.css'

function App() {
  const [notice, setNotice] = useState(false)

  return (
    <main className="title-screen">
      <WorldMapBackdrop />
      <div className="title-screen__veil" aria-hidden="true" />

      <header className="title-bar">
        <span>AFOW / War Archive</span>
        <span className="title-bar__meta">1983 / Classified</span>
      </header>

      <section className="title-screen__body">
        <div className="title-block">
          <p className="title-block__kicker">
            An interactive archive of the seven-month Ash War.
          </p>
          <h1 className="title-block__title" aria-label="AFOW: The Ash War">
            <span className="title-block__mark">AFOW</span>
            <span className="title-block__name">The Ash War</span>
          </h1>
          <p className="title-block__slogan">
            Win the war.
            <br />
            Keep the world.
          </p>
          <p className="title-block__frame">
            Alternate 1983. Late twenty-first-century hardware.
          </p>
        </div>

        <aside className="dossier" aria-label="Doomsday Clock dossier">
          <div className="dossier__header">
            <span>File 07-ASH / Doomsday Clock</span>
            <span className="dossier__stamp">Classified</span>
          </div>
          <DoomsdayClock />
          <div className="dossier__footer">
            <span>Three minutes to midnight</span>
            <span>Archive Terminal 07</span>
          </div>
        </aside>
      </section>

      <footer className="title-screen__footer">
        <button
          type="button"
          className="operation-button"
          onClick={() => setNotice(true)}
        >
          New Operation
        </button>
        <p className="title-screen__note" role="status" aria-live="polite">
          {notice
            ? 'The war room is not installed yet. This is the M0 foundation shell; M1 builds the engine and M2 builds the command interface.'
            : 'The archive terminal is initializing.'}
        </p>
      </footer>
    </main>
  )
}

export default App
