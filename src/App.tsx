import { useState } from 'react'
import { BlocEmblems } from './components/BlocEmblems'
import { CommandCenter } from './components/CommandCenter'
import { FeatureStrip } from './components/FeatureStrip'
import { WarGlobe } from './components/WarGlobe'
import './App.css'

function App() {
  const [notice, setNotice] = useState(false)

  return (
    <main className="title-screen">
      <header className="title-bar">
        <span className="title-bar__mark">AFOW / Strategic Command</span>
        <span className="title-bar__meta">Alternate 1983 / 11:57</span>
      </header>

      <section className="title-screen__body">
        <div className="title-block">
          <BlocEmblems />

          <p className="title-block__kicker">
            Alternate 1983 / Seven-month global conflict
          </p>

          <h1 className="title-block__title" aria-label="AFOW: The Ash War">
            <span className="title-block__title-top">AFOW:</span>
            <span className="title-block__title-main">The Ash War</span>
          </h1>

          <p className="title-block__slogan">
            <span>Win the war. Save the world.</span>
          </p>

          <p className="title-block__tagline">Victory is not survival.</p>

          <p className="title-block__frame">
            A turn-based geopolitical strategy game and interactive military
            encyclopedia.
          </p>

          <div className="title-block__actions">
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
          </div>
        </div>

        <WarGlobe />
      </section>

      <CommandCenter />
      <FeatureStrip />
    </main>
  )
}

export default App
