import type { Preferences } from '../ui/preferences'
import { Modal } from './Modal'

interface HelpOverlayProps {
  onClose: () => void
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
}

export function HelpOverlay({
  onClose,
  preferences,
  onPreferencesChange,
}: HelpOverlayProps) {
  const toggle = (key: 'reducedMotion' | 'sound' | 'music') => {
    onPreferencesChange({ [key]: !preferences[key] })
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
                <strong>Read the map.</strong> Select a formation in the order of battle or on the
                map, then read its strength, organization, supply, and current order. The region
                file shows owner, terrain, garrison, fortification, and active battles.
              </li>
              <li>
                <strong>Command the map.</strong> With a friendly formation selected, click a
                friendly region to move there or a rival region to attack. Movement takes days;
                a battle pins the formation until it resolves. Switch to Inspect to read the map
                without issuing a movement order. Press Space to pause or resume the clock.
              </li>
              <li>
                <strong>Use regional orders.</strong> Fortify, industrial grant, civil defense,
                garrison, diplomatic overture, and strategic strike are immediate political
                orders. They cost political capital and, for a strike, warheads. They do not
                replace the operational movement order.
              </li>
              <li>
                <strong>Keep the bureaux busy.</strong> Open Research to run one military and one
                civil project in parallel. Opening a project costs research reserve; projects
                advance with weekly research income. Open the Design Bureau to field a laboratory
                draft once for a permanent campaign bonus.
              </li>
              <li>
                <strong>Set the industrial line.</strong> Open Economy to set five standing shares
                of weekly industrial capacity: conventional forces, strategic forces,
                infrastructure, civil defense, and research. The shares persist until changed.
              </li>
              <li>
                <strong>Open a channel.</strong> Diplomacy uses envoys to warm relations. Offers
                cost political capital and are answered after two days. Non-aggression,
                ceasefire, and alliance pacts block new attacks until renounced.
              </li>
              <li>
                <strong>Run the clock.</strong> Resuming the clock lets the AI blocs act, applies
                weekly production and research, and may draw an event. Events pause the campaign
                until you choose a response and read the outcome.
              </li>
            </ol>
          </section>

          <section className="help-section">
            <p className="section-kicker">The seven-month clock</p>
            <p>
              The campaign runs to day 210, to a bloc controlling 30 of the 48 regions, or to
              midnight on the Doomsday Clock. Strategic strikes are fast and costly: they damage
              a region and move the clock toward midnight. The ending report separates military
              victory from civilization survival.
            </p>
            <p>
              During play, escalation at 80 or above advances the Doomsday Clock, war exhaustion
              at 80 or above reduces every bloc’s stability, two survival indicators below 20
              reduce stability, and nuclear winter drains food, medical capacity, and electricity.
              A high military position does not guarantee a survivable peace. A command with no
              regions, or fewer than eight, cannot claim a victory ending.
            </p>
            <p>
              AI blocs issue operational orders on alternating days, reinforce weekly, and may
              launch strategic strikes under extreme escalation. They respect standing pacts.
              In Observer mode the AI plays every bloc and events resolve with the first choice.
            </p>
          </section>

          <section className="help-section">
            <p className="section-kicker">Modes</p>
            <dl className="help-definitions">
              <div>
                <dt>Historical Campaign</dt>
                <dd>The first eligible event in archive order, with a pinned seed.</dd>
              </div>
              <div>
                <dt>Alternate History</dt>
                <dd>Weighted events and the full strategic clock.</dd>
              </div>
              <div>
                <dt>Sandbox</dt>
                <dd>Your own starting pools, stability, Doomsday clock, and campaign length.</dd>
              </div>
              <div>
                <dt>Observer</dt>
                <dd>
                  The AI plays every bloc; events resolve with the first choice; you watch and may
                  pause.
                </dd>
              </div>
            </dl>
          </section>

          <section className="help-section">
            <p className="section-kicker">Guided tutorial</p>
            <p>
              The in-game tutorial walks through the map, orders, research, industrial
              allocation, running the clock, and reading the ending report. It stays beside the
              interface, waits for each action, and can be skipped at any point. Open it from
              the title screen.
            </p>
          </section>

          <section className="help-section">
            <p className="section-kicker">Reference</p>
            <p>
              The Field Archive contains the full encyclopedia: blocs, technologies, events, and
              the history of the Ash War. The Design Bureau is the campaign face of the fictional
              modular laboratory: fielding a draft costs research and industry and grants a
              permanent bonus. Saved laboratory projects can also be selected as Sandbox loadouts.
            </p>
          </section>
        </div>

        <aside className="help__aside">
          <section className="help-settings">
            <p className="section-kicker">Display & audio</p>
            <button
              type="button"
              className="help-toggle"
              data-cue="toggle"
              onClick={() => toggle('reducedMotion')}
              aria-pressed={preferences.reducedMotion}
            >
              <span>Reduced motion</span>
              <strong>{preferences.reducedMotion ? 'On' : 'Off'}</strong>
            </button>
            <button
              type="button"
              className="help-toggle"
              data-cue="toggle"
              onClick={() => toggle('sound')}
              aria-pressed={preferences.sound}
            >
              <span>Synthesized sound</span>
              <strong>{preferences.sound ? 'On' : 'Off'}</strong>
            </button>
            <label className="help-volume">
              <span>Sound volume</span>
              <strong>{Math.round(preferences.volume * 100)}%</strong>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(preferences.volume * 100)}
                aria-label="Sound volume"
                onChange={(event) =>
                  onPreferencesChange({ volume: Number(event.target.value) / 100 })
                }
              />
            </label>
            <button
              type="button"
              className="help-toggle"
              data-cue="toggle"
              onClick={() => toggle('music')}
              aria-pressed={preferences.music}
            >
              <span>Background music</span>
              <strong>{preferences.music ? 'On' : 'Off'}</strong>
            </button>
            <label className="help-volume">
              <span>Music volume</span>
              <strong>{Math.round(preferences.musicVolume * 100)}%</strong>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(preferences.musicVolume * 100)}
                aria-label="Music volume"
                onChange={(event) =>
                  onPreferencesChange({ musicVolume: Number(event.target.value) / 100 })
                }
              />
            </label>
            <p>
              Synthesized cues mark every action, order, event, and ending. Background music
              follows the title, command room, high-tension, and ending scenes. The speaker button
              in any header mutes both; use these controls to mute only the music. The
              reduced-motion setting also follows your system preference until you change it.
            </p>
            <p className="help-credit">
              Music: “Sector”, “Pulse”, “Urgent”, and “Transmission” by SRG774, from the Dark Sci-Fi
              Audio Pack, released under CC0 1.0. Transcoded and level-matched for web delivery.{' '}
              <a
                href="https://opengameart.org/content/dark-sci-fi-audio-pack"
                target="_blank"
                rel="noreferrer"
              >
                Source and license
              </a>
              .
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
                  <kbd>Space</kbd> outside a control
                </dt>
                <dd>Pause or resume the operational clock.</dd>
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
