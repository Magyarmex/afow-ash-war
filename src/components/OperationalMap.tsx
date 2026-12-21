import { useMemo, useState, type KeyboardEvent } from 'react'
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Feature, FeatureCollection } from 'geojson'
import world from 'world-atlas/countries-110m.json'
import { REGIONS, REGION_BY_ID } from '../data/regions'
import { COUNTRY_REGION, REGION_COORDS } from '../data/worldRegions'
import type {
  OperationalBattle,
  OperationalMapState,
  OperationalUnit,
  RegionId,
} from '../engine/types'
import { blocShortName, ownerClass } from '../ui/format'

const VIEW_WIDTH = 1000
const VIEW_HEIGHT = 560

type CountryFeature = Feature & {
  properties: {
    name?: string
  }
}

type CountryCollection = FeatureCollection & {
  features: CountryFeature[]
}

interface OperationalMapProps {
  preview?: OperationalUnit['order']
  state: OperationalMapState
  selectedRegionId: RegionId | null
  selectedUnitId: string | null
  onSelectRegion: (regionId: RegionId) => void
  onSelectUnit: (unitId: string) => void
  onSelectBattle?: (regionId: RegionId) => void
}

interface Marker {
  id: RegionId
  x: number
  y: number
}

function pointsFor(
  unit: OperationalUnit,
  markers: Map<RegionId, Marker>,
): Array<{ x: number; y: number }> {
  if (!unit.order) return []
  return [unit.regionId, ...unit.order.path]
    .map((regionId) => markers.get(regionId))
    .filter((marker): marker is Marker => marker !== undefined)
    .map((marker) => ({ x: marker.x, y: marker.y }))
}

export function OperationalMap({
  state,
  preview,
  selectedRegionId,
  selectedUnitId,
  onSelectRegion,
  onSelectUnit,
  onSelectBattle,
}: OperationalMapProps) {
  const [zoom, setZoom] = useState(1)
  const map = useMemo(() => {
    const topology = world as unknown as {
      objects: { countries: unknown }
    }
    const collection = feature(
      topology as never,
      topology.objects.countries as never,
    ) as unknown as CountryCollection

    const projection = geoNaturalEarth1().fitExtent(
      [
        [24, 24],
        [VIEW_WIDTH - 24, VIEW_HEIGHT - 24],
      ],
      { type: 'Sphere' } as never,
    )
    const path = geoPath(projection)
    const grouped = new Map<RegionId, CountryFeature[]>()
    const unclaimed: CountryFeature[] = []

    for (const country of collection.features) {
      const name = country.properties?.name
      if (typeof name !== 'string') continue
      const regionId = COUNTRY_REGION[name]
      if (!regionId) {
        unclaimed.push(country)
        continue
      }
      const features = grouped.get(regionId) ?? []
      features.push(country)
      grouped.set(regionId, features)
    }

    const paths = new Map<RegionId, string>()
    for (const [regionId, features] of grouped) {
      paths.set(regionId, path({ type: 'FeatureCollection', features } as never) ?? '')
    }

    const markers: Marker[] = REGIONS.map((region) => {
      const coords = REGION_COORDS[region.id]
      const point = coords ? projection([coords[1], coords[0]]) : null
      return {
        id: region.id,
        x: point?.[0] ?? 0,
        y: point?.[1] ?? 0,
      }
    })

    return {
      sphere: path({ type: 'Sphere' } as never) ?? '',
      graticule: path(geoGraticule10()) ?? '',
      unclaimed: path({ type: 'FeatureCollection', features: unclaimed } as never) ?? '',
      paths,
      markers,
    }
  }, [])

  const markerById = useMemo(() => {
    const markers = new Map<RegionId, Marker>()
    for (const marker of map.markers) markers.set(marker.id, marker)
    return markers
  }, [map.markers])

  const unitsByRegion = useMemo(() => {
    const grouped = new Map<RegionId, OperationalUnit[]>()
    for (const unit of Object.values(state.units)) {
      if (unit.strength <= 0) continue
      const units = grouped.get(unit.regionId) ?? []
      units.push(unit)
      grouped.set(unit.regionId, units)
    }
    for (const units of grouped.values()) units.sort((a, b) => a.id.localeCompare(b.id))
    return grouped
  }, [state.units])

  const battlesByRegion = useMemo(() => {
    const battles = new Map<RegionId, OperationalBattle>()
    for (const battle of Object.values(state.battles)) battles.set(battle.regionId, battle)
    return battles
  }, [state.battles])

  const selectedUnit = selectedUnitId ? state.units[selectedUnitId] : undefined
  const arrowPoints = selectedUnit
    ? pointsFor({ ...selectedUnit, order: preview ?? selectedUnit.order }, markerById)
    : []
  const selectedUnitRegion = selectedUnit?.regionId ?? null

  const select = (regionId: RegionId) => onSelectRegion(regionId)
  const onKeyDown = (event: KeyboardEvent<SVGPathElement>, regionId: RegionId, index: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      select(regionId)
      return
    }
    if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      return
    }
    event.preventDefault()
    let nextIndex = index
    if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = REGIONS.length - 1
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % REGIONS.length
    } else {
      nextIndex = (index - 1 + REGIONS.length) % REGIONS.length
    }
    const next = REGIONS[nextIndex]
    if (!next) return
    requestAnimationFrame(() => {
      document
        .querySelector<SVGPathElement>(`path.live-map-region[data-region-id="${next.id}"]`)
        ?.focus()
    })
  }

  const focus = selectedRegionId ? markerById.get(selectedRegionId) : null
  const width = VIEW_WIDTH / zoom
  const height = 470 / zoom
  const x = Math.max(0, Math.min(VIEW_WIDTH - width, (focus?.x ?? 500) - width / 2))
  const y = Math.max(15, Math.min(500 - height, (focus?.y ?? 250) - height / 2))
  return (
    <div className="atlas">
      <div className="zoom">
        <button
          aria-label="Zoom in on selected region"
          disabled={zoom === 4}
          onClick={() => setZoom(zoom * 2)}
        >
          +
        </button>
        <button aria-label="Zoom out" disabled={zoom === 1} onClick={() => setZoom(zoom / 2)}>
          −
        </button>
      </div>
      <svg
        className="war-map live-war-map"
        viewBox={`${x} ${y} ${width} ${height}`}
        role="group"
        aria-label="Operational map with formations, movement arrows, and battles"
      >
        <title>Operational map. Select a friendly formation, then a region.</title>
        <defs>
          <radialGradient id="live-war-ocean" cx="50%" cy="42%" r="75%">
            <stop offset="0%" stopColor="#172422" />
            <stop offset="65%" stopColor="#0d1514" />
            <stop offset="100%" stopColor="#080c0b" />
          </radialGradient>
          <marker
            id="live-arrow-move"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path
              d="M0,0 L6,3 L0,6 Z"
              className="live-map-arrow__head live-map-arrow__head--move"
            />
          </marker>
          <marker
            id="live-arrow-attack"
            markerWidth="6"
            markerHeight="6"
            refX="5"
            refY="3"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path
              d="M0,0 L6,3 L0,6 Z"
              className="live-map-arrow__head live-map-arrow__head--attack"
            />
          </marker>
        </defs>

        <path className="war-map__sphere" d={map.sphere} fill="url(#live-war-ocean)" />
        <path className="war-map__graticule" d={map.graticule} />
        <path className="war-map__unclaimed" d={map.unclaimed} />

        <g>
          {REGIONS.map((region, index) => {
            const d = map.paths.get(region.id)
            if (!d) return null
            const owner = state.owners[region.id] ?? region.owner
            const selected = selectedRegionId === region.id
            const hasBattle = battlesByRegion.has(region.id)
            const isFront =
              owner !== 'neutral' &&
              region.adjacent.some((adjacentId) => {
                const adjacentOwner = state.owners[adjacentId]
                if (owner === state.playerBloc) {
                  return (
                    adjacentOwner !== undefined &&
                    adjacentOwner !== state.playerBloc &&
                    adjacentOwner !== 'neutral'
                  )
                }
                return adjacentOwner === state.playerBloc
              })
            return (
              <path
                key={region.id}
                d={d}
                data-region-id={region.id}
                className={[
                  'map-region',
                  'live-map-region',
                  ownerClass(owner),
                  owner === state.playerBloc ? 'is-player' : '',
                  selected ? 'is-selected' : '',
                  isFront ? 'is-front' : '',
                  hasBattle ? 'is-contested' : '',
                  selectedUnitRegion === region.id ? 'is-unit-selected' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                role="button"
                tabIndex={selected || (!selectedRegionId && index === 0) ? 0 : -1}
                aria-label={`${region.name}, ${blocShortName(owner)}${selected ? ', selected' : ''}${hasBattle ? ', contested' : ''}`}
                aria-pressed={selected}
                onClick={() => select(region.id)}
                onKeyDown={(event) => onKeyDown(event, region.id, index)}
              >
                <title>{`${region.name} — ${blocShortName(owner)}`}</title>
              </path>
            )
          })}
        </g>

        <g>
          {map.markers.map((marker) => {
            const region = REGIONS.find((candidate) => candidate.id === marker.id)
            if (!region) return null
            const owner = state.owners[marker.id] ?? region.owner
            const selected = selectedRegionId === marker.id
            return (
              <g
                key={marker.id}
                data-region-id={marker.id}
                aria-hidden="true"
                onClick={() => select(marker.id)}
                className={[
                  'map-marker',
                  'live-map-marker',
                  ownerClass(owner),
                  owner === state.playerBloc ? 'is-player' : '',
                  selected ? 'is-selected' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                transform={`translate(${marker.x} ${marker.y})`}
              >
                <circle className="map-marker__hit" r="10" />
                <circle className="map-marker__pulse" r="7.5" />
                <circle className="map-marker__ring" r="6.5" />
                <circle className="map-marker__dot" r="2.7" />
                <title>{`${region.name} — ${blocShortName(owner)}`}</title>
              </g>
            )
          })}
        </g>

        {arrowPoints.length > 1 ? (
          <polyline
            className={
              (preview ?? selectedUnit?.order)?.kind === 'attack'
                ? 'live-map-arrow live-map-arrow--attack'
                : 'live-map-arrow'
            }
            points={arrowPoints.map((point) => `${point.x},${point.y}`).join(' ')}
            markerEnd={
              (preview ?? selectedUnit?.order)?.kind === 'attack'
                ? 'url(#live-arrow-attack)'
                : 'url(#live-arrow-move)'
            }
          />
        ) : null}

        <g>
          {[...unitsByRegion.entries()].map(([regionId, units]) => {
            const marker = markerById.get(regionId)
            if (!marker) return null
            const battle = battlesByRegion.get(regionId)
            const offset = battle ? 16 : 0
            return units.map((unit, index) => {
              const x = marker.x + (index - (units.length - 1) / 2) * 27
              const y = marker.y - offset
              const isPlayer = unit.bloc === state.playerBloc
              const selected = selectedUnitId === unit.id
              return (
                <g
                  key={unit.id}
                  className={[
                    'live-unit',
                    ownerClass(unit.bloc),
                    isPlayer ? 'is-player' : '',
                    selected ? 'is-selected' : '',
                    unit.engagedBattleId ? 'is-engaged' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  transform={`translate(${x} ${y}) scale(${zoom === 1 ? 0.92 : 0.7})`}
                  role={isPlayer ? 'button' : undefined}
                  tabIndex={isPlayer ? 0 : undefined}
                  aria-label={
                    isPlayer
                      ? `${unit.name}, ${blocShortName(unit.bloc)}, strength ${Math.round(unit.strength)}`
                      : undefined
                  }
                  aria-pressed={isPlayer ? selected : undefined}
                  onClick={(event) => {
                    if (!isPlayer) return select(regionId)
                    event.stopPropagation()
                    onSelectUnit(unit.id)
                  }}
                  onKeyDown={(event) => {
                    if (!isPlayer) return
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      event.stopPropagation()
                      onSelectUnit(unit.id)
                    }
                  }}
                >
                  <title>
                    {`${unit.name} — ${blocShortName(unit.bloc)} · strength ${Math.round(unit.strength)} · organization ${Math.round(unit.organization)}`}
                  </title>
                  <rect className="live-unit__plate" x="-12" y="-10" width="24" height="20" />
                  <path d="M-9 -7L9 5M-9 5L9 -7" stroke="var(--owner-color)" strokeWidth="2" />
                  <rect
                    className="live-unit__bar"
                    x="-10"
                    y="6"
                    width={unit.strength / 5}
                    height="2"
                  />
                </g>
              )
            })
          })}
        </g>

        <g>
          {[...battlesByRegion.entries()].map(([regionId, battle]) => {
            const marker = markerById.get(regionId)
            if (!marker) return null
            const relation =
              battle.attackerBloc === state.playerBloc
                ? 'is-attacking'
                : battle.defenderBloc === state.playerBloc
                  ? 'is-defending'
                  : 'is-third-party'
            return (
              <g
                key={battle.id}
                className={`live-battle-bubble ${relation}`}
                transform={`translate(${marker.x} ${marker.y + 6})`}
                role="button"
                tabIndex={0}
                aria-label={`Battle for ${REGION_BY_ID[regionId]?.name ?? regionId}, ${Math.round(battle.progress)} percent`}
                onClick={(event) => {
                  event.stopPropagation()
                  ;(onSelectBattle ?? onSelectRegion)(regionId)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    event.stopPropagation()
                    ;(onSelectBattle ?? onSelectRegion)(regionId)
                  }
                }}
              >
                <title>
                  {`Battle for ${REGION_BY_ID[regionId]?.name ?? regionId}: ${Math.round(battle.progress)}%`}
                </title>
                <circle className="live-battle-bubble__pulse" r="18" />
                <circle className="live-battle-bubble__ring" r="13" />
                <text className="live-battle-bubble__text" x="0" y="0" textAnchor="middle">
                  {Math.round(battle.progress)}%
                </text>
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}
