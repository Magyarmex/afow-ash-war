import type { Preferences } from '../ui/preferences'

interface SoundToggleProps {
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
  compact?: boolean
}

export function SoundToggle({
  preferences,
  onPreferencesChange,
  compact = false,
}: SoundToggleProps) {
  const enabled = preferences.sound
  const label = enabled ? 'Mute synthesized sound' : 'Enable synthesized sound'

  return (
    <button
      type="button"
      className={compact ? 'sound-toggle sound-toggle--compact' : 'sound-toggle'}
      aria-label={label}
      aria-pressed={enabled}
      title={label}
      data-cue="toggle"
      onClick={() => onPreferencesChange({ sound: !enabled })}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9Z" />
        {enabled ? (
          <>
            <path d="M16 9c1.2 1.6 1.2 4.4 0 6" />
            <path d="M19 6.5c2.5 3 2.5 8 0 11" />
          </>
        ) : (
          <path d="m16 9 5 6M21 9l-5 6" />
        )}
      </svg>
      <span className="sound-toggle__label">{enabled ? 'Sound on' : 'Sound off'}</span>
    </button>
  )
}
