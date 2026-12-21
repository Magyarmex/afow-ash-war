import { PLAYABLE_BLOCS } from '../data/blocs'
import type { GameState, RegionId } from '../engine/types'
import { alignmentOf } from '../engine/diplomacy'
import {
  blocName,
  ownerClass,
  regionCode,
  regionGroupLabel,
  stabilityLabel,
} from '../ui/format'
import { BlocEmblem, type Bloc } from './BlocEmblems'

interface RegionDossierProps {
  game: GameState
  regionId: RegionId | null
  onSelectRegion: (regionId: RegionId) => void
  onOpenCodex?: (entryId?: string | null) => void
}

function StatBar({
  label,
  value,
  displayValue,
  tone,
}: {
  label: string
  value: number
  displayValue?: string
  tone?: string
}) {
  return (
    <div className="dossier-stat">
      <span className="dossier-stat__label">{label}</span>
      <span className="dossier-stat__value">{displayValue ?? value}</span>
      <span className={tone ? `dossier-stat__bar ${tone}` : 'dossier-stat__bar'}>
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </span>
    </div>
  )
}

export function RegionDossier({
  game,
  regionId,
  onSelectRegion,
  onOpenCodex,
}: RegionDossierProps) {
  const region = regionId ? game.regions[regionId] : null
  if (!region) {
    return (
      <section className="dossier dossier--empty">
        <p className="section-kicker">Region dossier</p>
        <h2>No region selected</h2>
        <p>
          Choose a region on the map table or from the region index. Its dossier and available
          orders will appear here.
        </p>
      </section>
    )
  }

  const owner = region.owner
  const playerAlignment = alignmentOf(game, region.id, game.playerBloc)

  return (
    <section className="dossier">
      <header className="dossier__header">
        <div>
          <p className="dossier__file">
            Region file {regionCode(region.id)} / {regionGroupLabel(region.group)}
          </p>
          <h2 className="dossier__name">{region.name}</h2>
        </div>
        <span className={`dossier__owner ${ownerClass(owner)}`}>
          {owner === 'neutral' ? (
            <span className="neutral-mark" aria-hidden="true" />
          ) : (
            <BlocEmblem bloc={owner as Bloc} />
          )}
          {blocName(owner)}
        </span>
      </header>

      <p className="dossier__description">{region.description}</p>

      <div className="dossier__facts">
        <div>
          <span>Terrain</span>
          <strong>{region.terrain}</strong>
        </div>
        <div>
          <span>Population</span>
          <strong>{region.population}</strong>
        </div>
        <div>
          <span>Strategic value</span>
          <strong>{region.strategicValue}</strong>
        </div>
        <div>
          <span>Stability</span>
          <strong>
            {region.stability} · {stabilityLabel(region.stability)}
          </strong>
        </div>
      </div>

      <div className="dossier__stats">
        <StatBar label="Industry" value={region.industry} tone="tone-amber" />
        <StatBar label="Research" value={region.research} tone="tone-sage" />
        <StatBar label="Food" value={region.food} tone="tone-sage" />
        <StatBar label="Infrastructure" value={region.infrastructure} tone="tone-amber" />
        <StatBar label="Stability" value={region.stability} tone="tone-sage" />
        {owner === 'neutral' ? (
          <StatBar label="Your alignment" value={playerAlignment} tone="tone-paper" />
        ) : null}
      </div>

      <div className="dossier__garrison">
        <div>
          <span>Garrison</span>
          <strong>{region.garrison}</strong>
        </div>
        <div>
          <span>Fortification</span>
          <strong>{region.fortification} / 6</strong>
        </div>
        <div>
          <span>{owner === 'neutral' ? 'Status' : 'Sovereign'}</span>
          <strong>{owner === 'neutral' ? 'Neutral' : blocName(owner)}</strong>
        </div>
      </div>

      {owner === 'neutral' ? (
        <div className="dossier__influence">
          {PLAYABLE_BLOCS.map((bloc) => (
            <div key={bloc.id}>
              <span>{bloc.shortName}</span>
              <strong>{region.alignments[bloc.id as keyof typeof region.alignments]}</strong>
            </div>
          ))}
        </div>
      ) : null}

      <div className="dossier__adjacent">
        <p className="section-kicker">Borders</p>
        <div className="adjacent-list">
          {region.adjacent.map((adjacentId) => {
            const adjacent = game.regions[adjacentId]
            if (!adjacent) return null
            return (
              <button
                key={adjacentId}
                type="button"
                className="adjacent-button"
                data-cue="select"
                onClick={() => onSelectRegion(adjacentId)}
              >
                <span className={`adjacent-dot ${ownerClass(adjacent.owner)}`} aria-hidden="true" />
                {adjacent.name}
              </button>
            )
          })}
        </div>
      </div>
      {onOpenCodex ? (
        <button
          type="button"
          className="dossier-archive-button"
          data-cue="archive"
          onClick={() => onOpenCodex(`bloc:${owner}`)}
        >
          Open field archive: {blocName(owner)}
        </button>
      ) : null}
    </section>
  )
}
