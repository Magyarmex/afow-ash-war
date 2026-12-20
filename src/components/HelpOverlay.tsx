import { useState } from 'react'
import type { Preferences } from '../ui/preferences'
import {
  loadPreferences,
  updatePreferences,
} from '../ui/preferences'
import { Modal } from './Modal'

interface HelpOverlayProps {
  onClose: () => void
}

function readPreferences(): Preferences {
  try {
    return loadPreferences(window.localStorage)
  } catch {
    return { reducedMotion: false, sound: false }
  }
}

export function HelpOverlay({ onClose }: HelpOverlayProps) {
  const [preferences, setPreferences] = useState<Preferences>(readPreferences)

  const toggle = (key: keyof Preferences) => {
    try {
      const next = updatePreferences(window.localStorage, {
        [key]: !preferences[key],
      })
      setPreferences(next)
    } catch {
      setPreferences((current) => ({ ...current, [key]: !current[key] }))
    }
  }

  return (
    <Modal
      title="Field Manual"
      eyebrow="Tutorial / controls / display"
      onClose={onClose}
      className="modal--help"
    >
      <div className="help">
        <div className="help__guide">
          <section className="help-section">
            <p className="section-kicker">Quick start</p>
            <ol className="help-steps">
              <li>
                <strong>Read the map.</strong> Select a region on the map or in the region index.
                Its dossier shows the owner, terrain, garrison, stability, industry, and bloc
                influence.
              </li>
              <li>
                <strong>Issue up to two orders.</strong> Each order costs political capital, a
                warhead, or an order slot. The order buttons show the price before you commit.
              </li>
              <li>
                <strong>Keep the bureau busy.</strong> Open Research and start a project. Research
                points accrue each turn, and completed technologies improve your pools.
              </li>
              <li>
                <strong>Set the industrial line.</strong> Open Economy to shift allocation between
                industry, research, political capital, and stability.
              </li>
              <li>
                <strong>End the turn.</strong> Events arrive before the next orders phase. Read the
                choices, pick a response, and watch the consequences in the field log.
              </li>
            </ol>
          </section>

          <section className="help-section">
            <p className="section-kicker">The seven-month clock</p>
            <p>
              The campaign runs to its turn limit, to a dominant military position, or to midnight
              on the Doomsday Clock. Strategic strikes are fast and costly: they damage a region
              and move the clock toward midnight. The ending report separates military victory
              from civilization survival.
            </p>
            <p>
              Escalation, war exhaustion, and the six survival indicators continue to move after
              the shooting stops. A high military position does not guarantee a survivable peace.
            </p>
          </section>

          <section className="help-section">
            <p className="section-kicker">Modes</p>
            <dl className="help-definitions">
              <div>
                <dt>Historical Campaign</dt>
                <dd>The canonical event order and a pinned seed.</dd>
              </div>
              <div>
                <dt>Alternate History</dt>
                <dd>Weighted events and the full strategic clock.</dd>
              </div>
              <div>
                <dt>Sandbox</dt>
                <dd>Your own starting pools, stability, clock, and campaign length.</dd>
              </div>
              <div>
                <dt>Observer</dt>
                <dd>The AI plays every bloc; you watch and may pause.</dd>
              </div>
            </dl>
          </section>

          <section className="help-section">
            <p className="section-kicker">Reference</p>
            <p>
              The Field Archive contains the full encyclopedia: blocs, technologies, events, and
              the history of the Ash War. The Ashworks Laboratory is a fictional modular project
              editor; saved projects can be selected as Sandbox loadouts.
            </p>
          </section>
        </div>

        <aside className="help__aside">
          <section className="help-settings">
            <p className="section-kicker">Display & audio</p>
            <button
              type="button"
              className="help-toggle"
              onClick={() => toggle('reducedMotion')}
              aria-pressed={preferences.reducedMotion}
            >
              <span>Reduced motion</span>
              <strong>{preferences.reducedMotion ? 'On' : 'Off'}</strong>
            </button>
            <button
              type="button"
              className="help-toggle"
              onClick={() => toggle('sound')}
              aria-pressed={preferences.sound}
            >
              <span>Synthesized sound</span>
              <strong>{preferences.sound ? 'On' : 'Off'}</strong>
            </button>
            <p>
              Sound is off by default and uses short synthesized tones only. The reduced-motion
              setting also follows your system preference until you change it.
            </p>
          </section>

          <section className="help-section">
            <p className="section-kicker">Keyboard</p>
            <dl className="help-keys">
              <div>
                <dt>
                  <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd>
                </dt>
                <dd>Move between controls.</dd>
              </div>
              <div>
                <dt>
                  <kbd>Enter</kbd> / <kbd>Space</kbd>
                </dt>
                <dd>Activate the focused control or region.</dd>
              </div>
              <div>
                <dt>
                  <kbd>Escape</kbd>
                </dt>
                <dd>Close the open dialog.</dd>
              </div>
              <div>
                <dt>
                  <kbd>?</kbd>
                </dt>
                <dd>Open or close this manual.</dd>
              </div>
            </dl>
          </section>

          <section className="help-section">
            <p className="section-kicker">Fiction notice</p>
            <p>
              AFOW: The Ash War is an original work of fiction. Its blocs, technologies, laboratory
              modules, and events are invented game systems. No real weapon engineering,
              specifications, targeting data, or actionable design information is included.
            </p>
          </section>
        </aside>
      </div>
    </Modal>
  )
}
