import { Settings } from './Settings'
import type { Preferences } from '../ui/preferences'
import { Modal } from './Modal'

interface HelpOverlayProps {
  onClose: () => void
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
}

export function HelpOverlay({ onClose, preferences, onPreferencesChange }: HelpOverlayProps) {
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
                <strong>Read the map.</strong> Select a formation from the roster or on the map,
                then read its strength, organization, supply, and current order. The region file
                shows owner, terrain, garrison, fortification, and active battles.
              </li>
              <li>
                <strong>Explore the war table.</strong> Expand pauses time. Drag to pan, scroll or
                pinch to zoom, and twist or Shift-drag to rotate. Locate centers the selected
                region. Choose Plan and drag to draw temporary arrows. They stay on this table until
                you clear them or leave the operation. Switch to Pan to select a region. With map
                focus, use WASD, Q/E, +/−, F and 0. Escape closes the expanded view.
              </li>
              <li>
                <strong>Act at the front.</strong> While paused, Next report advances to an arrival,
                a battle starting or ending, a diplomatic reply or the weekly report. Select one of
                your active fronts for Battle orders. Spend reserves to push, resupply your
                formations or evacuate civilians. You can do this once per battle.
              </li>
              <li>
                <strong>Preview a route.</strong> Pick a region or use Choose destination. Move
                through your own territory or attack across a friendly border. Compare power against
                defense, then confirm Move or Attack. Other armies can join the same front. At 100%
                attackers take the region. Capturing a region adds one escalation point, or two for
                strategic value 5. At zero or after 20 days defenders hold. Use Hold position to
                cancel a route before battle. Rebuild a lost army in uncontested territory for 12
                conventional reserves.
              </li>
              <li>
                <strong>Use regional orders.</strong> Fortify, industrial grant, civil defense,
                garrison, diplomatic overture, and strategic strike are immediate political orders.
                They cost political capital and, for a strike, warheads. They do not replace the
                operational movement order.
              </li>
              <li>
                <strong>Handle shortages.</strong> Crisis choices can spend more than you have.
                Emergency levies cost one stability for every four missing reserve points, rounded
                up. Check the levy before confirming.
              </li>
              <li>
                <strong>Keep the bureaux busy.</strong> Open Research to run one military and one
                civil project in parallel. Opening a project costs research reserve; projects
                advance with weekly research income. Open the Design Bureau to field a laboratory
                draft once for a permanent campaign bonus. To field another, use a new draft with a
                different mix of modules.
              </li>
              <li>
                <strong>Set the industrial line.</strong> Open Economy to set five standing shares
                of weekly industrial capacity: conventional forces, strategic forces,
                infrastructure, civil defense, and research. The shares persist until changed.
              </li>
              <li>
                <strong>Open a channel.</strong> Diplomacy uses envoys to warm relations. Offers
                cost political capital and are answered after two days. Non-aggression, ceasefire,
                and alliance pacts block new attacks while active. Secure a pact to hold a relief
                summit and reduce escalation.
              </li>
              <li>
                <strong>Run the clock.</strong> Use +1 day while paused, or press P to run or pause.
                Running lets the AI blocs act, applies weekly production and research, and may draw
                an event. Dialogs hold time. Events pause the campaign until you choose a response
                and read the outcome.
              </li>
            </ol>
          </section>

          <section className="help-section">
            <p className="section-kicker">The seven-month clock</p>
            <p>
              Open Objectives for a live forecast and optional missions. Rewards are automatic. The
              standard campaign runs to day 210, to a bloc controlling 30 of the 48 regions, or to
              midnight on the Doomsday Clock. Strategic strikes are fast and costly: they damage a
              region and move the clock toward midnight. The ending report separates military
              victory from civilization survival.
            </p>
            <p>
              During play, escalation at 80 or above advances the Doomsday Clock, war exhaustion at
              80 or above reduces every bloc’s stability, two survival indicators below 20 reduce
              stability, and nuclear winter drains food, medical capacity, and electricity. A high
              military position does not guarantee a survivable peace. A command with no regions, or
              fewer than eight, cannot claim a victory ending.
            </p>
            <p>
              AI blocs issue operational orders on alternating days, reinforce weekly, and may
              launch strategic strikes under extreme escalation. They respect standing pacts. In
              Observer mode the AI plays every bloc and events resolve with the first choice.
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
              The tutorial runs in a separate practice campaign. It never replaces your save. It
              covers the map, orders, research, industrial allocation, running the clock, and
              reading the ending report. It stays beside the interface, waits for each action, and
              can be skipped at any point. Open it from the title screen.
            </p>
          </section>

          <section className="help-section">
            <p className="section-kicker">Reference</p>
            <p>
              The Field Archive contains the full encyclopedia: blocs, technologies, events, and the
              history of the Ash War. The Design Bureau is the campaign face of the fictional
              modular laboratory: fielding a draft costs research and industry and grants a
              permanent bonus. Saved laboratory projects can also be selected as Sandbox loadouts.
            </p>
          </section>
        </div>

        <aside className="help__aside">
          <Settings preferences={preferences} onPreferencesChange={onPreferencesChange} />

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
                  <kbd>P</kbd> or <kbd>Space</kbd> outside a control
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
