import { useSyncExternalStore } from 'react'
import {
  chooseMusic,
  chosenTrack,
  MUSIC_TRACK_IDS,
  MUSIC_TRACKS,
  playingTrack,
  subscribeMusic,
} from '../ui/audio'
import type { Preferences } from '../ui/preferences'
import { Modal } from './Modal'

const originals = MUSIC_TRACK_IDS.filter((id) => MUSIC_TRACKS[id].license === 'AFOW')
const poster = import.meta.env.BASE_URL + 'poster.png'

interface Props {
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
  onClose: () => void
}

export function ArtAndMusic({ preferences, onPreferencesChange, onClose }: Props) {
  const choice = useSyncExternalStore(subscribeMusic, chosenTrack)
  const playing = useSyncExternalStore(subscribeMusic, playingTrack)
  const muted = !preferences.sound || !preferences.music || !preferences.musicVolume

  return (
    <Modal title="Art & Music" eyebrow="AFOW / War Table Edition" onClose={onClose}>
      <div className="game-extras">
        <a href={poster} target="_blank" rel="noreferrer" className="extras-poster">
          <img src={poster} alt="The Ash War promotional poster" />
          View full poster ↗
        </a>
        <section aria-label="Original soundtrack">
          <h3>Original soundtrack</h3>
          {originals.map((id, index) => (
            <button
              key={id}
              aria-pressed={choice === id}
              onClick={() => {
                if (muted) {
                  onPreferencesChange({
                    sound: true, music: true, musicVolume: preferences.musicVolume || 0.4,
                  })
                }
                chooseMusic(id)
              }}
            >
              <span>0{index + 1}</span>
              {MUSIC_TRACKS[id].title}
              <span aria-hidden="true">{playing === id ? '♫' : '▶'}</span>
            </button>
          ))}
          <p>{muted ? 'Choose a track to turn sound on.' : 'Select a track to loop it, or follow the action with Auto.'}</p>
          <div className="extras-mix">
            <button aria-pressed={!choice} onClick={() => chooseMusic(null)}>Auto</button>
            <button onClick={() => onPreferencesChange({music: !preferences.music})}>
              {preferences.music ? 'Mute music' : 'Enable music'}
            </button>
          </div>
          <a className="stamp-button" href={import.meta.env.BASE_URL + 'ost.zip'} download="AFOW-Original-Soundtrack.zip">
            Download album · 5 MP3s
          </a>
        </section>
      </div>
    </Modal>
  )
}
