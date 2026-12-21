import type { Preferences } from '../ui/preferences'
interface SettingsProps {
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
}

export function Settings({ preferences, onPreferencesChange }: SettingsProps) {
  const toggle = (key: 'reducedMotion' | 'sound' | 'music') => {
    onPreferencesChange({ [key]: !preferences[key] })
  }

  return (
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
        <span>Master sound</span>
        <strong>{preferences.sound ? 'On' : 'Off'}</strong>
      </button>
      <label className="help-volume">
        <span>Effects volume</span>
        <strong>{Math.round(preferences.volume * 100)}%</strong>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(preferences.volume * 100)}
          aria-label="Effects volume"
          onChange={(event) => onPreferencesChange({ volume: Number(event.target.value) / 100 })}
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
        Synthesized cues mark every action, order, event, and ending. Background music follows the
        title, command room, high-tension, and ending scenes. The speaker button in any header mutes
        both; use these controls to mute only the music. The reduced-motion setting also follows
        your system preference until you change it.
      </p>
      <p className="help-credit">
        Music: “Sector”, “Pulse”, “Urgent”, and “Transmission” by SRG774, from the Dark Sci-Fi Audio
        Pack, released under CC0 1.0. Transcoded and level-matched for web delivery.{' '}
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
  )
}
