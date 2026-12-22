# AFOW: The Ash War — Credits and Licenses

## Music

The five original instrumental tracks for the War Table edition are composed and synthesized by the project script [score.py](../scripts/score.py). The tracks share a D minor theme. Each has a different arrangement, tempo and scene. The renderer uses no external samples. To regenerate the MP3 files from the repository root, run `python scripts/score.py` with NumPy, SciPy and FFmpeg installed. These tools are optional for contributors. The browser plays the checked-in audio.

| Scene | Title | File |
|---|---|---|
| Title and setup rotation | City of Embers | `embers.mp3` |
| Command | The Meridian Line | `meridian.mp3` |
| Menu theme, active player front and all scene rotations | First Contact | `contact.mp3` |
| High escalation or nuclear winter | Blackout Protocol | `blackout.mp3` |
| Ending | What Remains | `dawn.mp3` |

The rotating archive selection uses four tracks from the **Dark Sci-Fi Audio Pack** by **SRG774**:

| Track | Use in AFOW | Source file | Local file |
|---|---|---|---|
| “Sector” | Title and setup screen | `sector_0.mp3` | `public/audio/sector.mp3` |
| “Pulse” | Command room, normal tension | `pulse_0.mp3` | `public/audio/pulse.mp3` |
| “Urgent” | High escalation or nuclear winter | `urgent_0.mp3` | `public/audio/urgent.mp3` |
| “Transmission” | Ending report | `transmission_1.mp3` | `public/audio/transmission.mp3` |

- **Pack:** [Dark Sci-Fi Audio Pack](https://opengameart.org/content/dark-sci-fi-audio-pack)
- **Author:** [SRG774](https://opengameart.org/users/srg774)
- **Published:** 2026-05-17 on OpenGameArt.org
- **License:** [CC0 1.0 Universal / Public Domain Dedication](https://creativecommons.org/publicdomain/zero/1.0/)
- **Attribution:** Not required by CC0. AFOW credits SRG774 with thanks.
- **Downloaded:** 2026-12-20
- **Modifications:** The four selected MP3 files were transcoded to 96 kbps, 44.1 kHz MP3 and loudness-normalized to approximately −18 LUFS for web delivery. Filenames were shortened. The compositions were not otherwise edited.

The original pack also contains “Airy”, “Title”, “Hover”, and “Victory”; those tracks are not shipped with AFOW.

### File integrity

```text
140cbe1d1624417dbb4cb52bbbd07ec70ebaeb43c85d9ffdf88a495bb8eb6232  public/audio/pulse.mp3
5fbe9bc9f219f467049178845fd80ff7f8562c981715311d017144b658cda53e  public/audio/sector.mp3
b9a4933570dc060e48bc4dd2eac47855a3400757d56bea91059a04d68acaa731  public/audio/transmission.mp3
c436967776e1fd8471f99e394ee283a10c00bf6b9d8a40dd69e34013f87f2d5d  public/audio/urgent.mp3
```

## Synthesized sound cues

The 54 short interface and event cues are original procedural Web Audio tones generated in `src/ui/audio.ts`. They are part of AFOW and do not use external samples.

## Fonts and art

The promotional poster (`poster.png`), Command edition cover and faction illustrations (`ashfall.webp` and `blocs.webp`) are original AI-generated art created for AFOW with OpenAI image generation. The lettering, icons, print treatment and map controls are SVG, CSS and HTML.

Barlow Condensed, IBM Plex Mono and Spectral are supplied via Fontsource under the SIL Open Font License 1.1. The build emits bundled dependency notices in `third-party-licenses.md`. The map uses Natural Earth geography via world-atlas, TopoJSON and D3. All AFOW blocs, technologies, laboratory modules, events, and statistics are fictional game systems.
