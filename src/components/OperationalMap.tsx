import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { geoGraticule10, geoEquirectangular, geoPath } from 'd3-geo'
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

import { MAX_ZOOM, scaleFor, toScreen, type Point } from '../ui/table'
import { useWarTable } from './useWarTable'
import '../styles/table.css'

type CountryFeature = Feature & {
  properties: {
    name?: string
  }
}

type CountryCollection = FeatureCollection & {
  features: CountryFeature[]
}

interface OperationalMapProps {
  expanded: boolean
  expand: () => void
  options: { id: string; days: number; kind: string }[]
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
  expanded,
  expand,
  preview,
  options,
  selectedRegionId,
  selectedUnitId,
  onSelectRegion,
  onSelectUnit,
  onSelectBattle,
}: OperationalMapProps) {
  const [hover, setHover] = useState<string | null>(null)
  const [names, setNames] = useState(true)
  const map = useMemo(() => {
    const topology = world as unknown as {
      objects: { countries: unknown }
    }
    const collection = feature(
      topology as never,
      topology.objects.countries as never,
    ) as unknown as CountryCollection

    const projection = geoEquirectangular()
      .scale(1000 / (2 * Math.PI))
      .translate([500, 250])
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

  const focus = selectedRegionId ? markerById.get(selectedRegionId) : undefined
  const table = useWarTable(focus)
  const { camera, frame, tool } = table
  const { width, height } = frame
  const { angle, center, zoom } = camera
  const scale = scaleFor(camera, frame)
  const screen = (point: Point) => toScreen(point, camera, frame)
  const pins = map.markers.map((m) => ({ id: m.id, ...screen(m) }))
  const pixelPins = new Map(pins.map((pin) => [pin.id, pin]))
  // Keep names upright and choose the most important ones first on crowded fronts.
  const priority = (id: string) =>
    id === hover
      ? 100
      : id === selectedRegionId
        ? 90
        : battlesByRegion.has(id)
          ? 70
          : unitsByRegion.has(id)
            ? 50
            : REGION_BY_ID[id].strategicValue
  const labels = []
  const occupied = pins.map((p) => ({
    x: p.x,
    y: p.y,
    w: unitsByRegion.has(p.id) || battlesByRegion.has(p.id) ? 11 : 3,
    h: unitsByRegion.has(p.id) || battlesByRegion.has(p.id) ? 10 : 3,
  }))
  for (const pin of [...pins].sort((a, b) => priority(b.id) - priority(a.id))) {
    const important = priority(pin.id) >= 70
    if (!important && (!names || (zoom < 1.5 && priority(pin.id) < 5))) continue
    const name = REGION_BY_ID[pin.id].name
    const w = name.length * (important ? 3.9 : 3.2) + 5
    const offset = unitsByRegion.has(pin.id) || battlesByRegion.has(pin.id) ? 23 : 15
    const positions = [
      [0, offset],
      [0, -offset],
      [w + offset - 6, 0],
      [-w - offset + 6, 0],
      [w * 0.8, offset],
      [-w * 0.8, offset],
      [w * 0.8, -offset],
      [-w * 0.8, -offset],
    ]
      .map(([dx, dy]) => ({ x: pin.x + dx, y: pin.y + dy }))
      .filter(({ x, y }) => x >= w && x <= width - w && y >= 10 && y <= height - 10)
    const fits =
      (boxes: typeof occupied) =>
      ({ x, y }: Point) =>
        !boxes.some((o) => Math.abs(o.x - x) < w + o.w && Math.abs(o.y - y) < 9 + o.h)
    const position =
      positions.find(fits(occupied)) ??
      (important ? positions.find(fits(occupied.slice(pins.length))) : undefined)
    if (position) {
      labels.push({ ...position, name, important, id: pin.id })
      occupied.push({ ...position, w, h: 9 })
    }
  }
  const lastFocus = useRef(focus)
  useEffect(() => {
    if (!focus || lastFocus.current === focus) return
    lastFocus.current = focus
    // A roster or destination selection outside the current view needs a pan.
    const pos = toScreen(focus, camera, frame)
    if (pos.x < 12 || pos.y < 12 || pos.x > width - 12 || pos.y > height - 12) table.centerOn(focus)
  }, [focus, camera, frame, width, height, table])
  const selectedUnit = selectedUnitId ? state.units[selectedUnitId] : undefined
  const arrowPoints = selectedUnit
    ? pointsFor({ ...selectedUnit, order: preview ?? selectedUnit.order }, pixelPins)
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
    table.centerOn(markerById.get(next.id))
    requestAnimationFrame(() => {
      document
        .querySelector<SVGPathElement>(`path.live-map-region[data-region-id="${next.id}"]`)
        ?.focus()
    })
  }

  const candidate = options.find((o) => o.id === hover)
  const linePoints = [...table.lines, ...(table.draft ? [table.draft] : [])]
  return (
    <>
      <div className="atlas" data-tool={tool}>
        <svg
          ref={table.svg}
          {...table.gestures}
          onPointerOver={(e) => {
            if (e.pointerType === 'mouse' && !e.buttons)
              setHover(
                (e.target as Element).closest('[data-region-id]')?.getAttribute('data-region-id') ??
                  null,
              )
          }}
          onPointerLeave={() => setHover(null)}
          className="war-map live-war-map"
          viewBox={`0 0 ${width} ${height}`}
          tabIndex={0}
          role="group"
          aria-label="Operational map. WASD pans, Q and E rotate, plus and minus zoom, F locates the selection, 0 resets."
        >
          <title>Drag to pan. Scroll to zoom. Shift and drag to rotate.</title>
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
            <marker
              id="pencil-arrow"
              markerWidth="7"
              markerHeight="7"
              refX="6"
              refY="3.5"
              orient="auto"
            >
              <path d="M0 0L7 3.5L0 7L2 3.5Z" fill="#ffda75" />
            </marker>
          </defs>

          <rect width={width} height={height} fill="url(#live-war-ocean)" />
          <g
            transform={`translate(${width / 2} ${height / 2}) rotate(${angle}) scale(${scale}) translate(${-center.x} ${-center.y})`}
          >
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
          </g>
          <g>
            {pins.map((marker) => {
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
                  transform={`translate(${marker.x} ${marker.y}) scale(${zoom < 2 ? 0.67 : 0.9})`}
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

          <g pointerEvents="none">
            {Object.values(state.units)
              .filter(
                (u) =>
                  u.bloc === state.playerBloc &&
                  u.order &&
                  !u.engagedBattleId &&
                  u.id !== selectedUnitId,
              )
              .map((u) => (
                <polyline
                  key={u.id}
                  className="standing-route"
                  points={pointsFor(u, pixelPins)
                    .map((p) => p.x + ',' + p.y)
                    .join(' ')}
                  markerEnd="url(#live-arrow-move)"
                />
              ))}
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
              const marker = pixelPins.get(regionId)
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
                    data-region-id={regionId}
                    className={[
                      'live-unit',
                      ownerClass(unit.bloc),
                      isPlayer ? 'is-player' : '',
                      selected ? 'is-selected' : '',
                      unit.engagedBattleId ? 'is-engaged' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    transform={`translate(${x} ${y}) scale(${zoom < 1.7 ? 0.68 : 0.95})`}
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
              const marker = pixelPins.get(regionId)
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
                  data-region-id={regionId}
                  className={`live-battle-bubble ${relation}`}
                  transform={`translate(${marker.x} ${marker.y + 3}) scale(${zoom < 2 ? 0.79 : 1})`}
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
          <g className="chart-labels">
            {labels.map((l) => (
              <text className={l.important ? 'priority' : ''} key={l.id} x={l.x} y={l.y}>
                {l.name}
              </text>
            ))}
            {linePoints.map(({ from, to }, index) => {
              const a = screen(from),
                b = screen(to)
              return (
                <g key={index}>
                  <circle cx={a.x} cy={a.y} r="3" fill="#ffda75" />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#ffda75"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    markerEnd="url(#pencil-arrow)"
                  />
                </g>
              )
            })}
          </g>
        </svg>
        <div className="chart-readout" aria-hidden="true">
          <b style={{ transform: `rotate(${angle}deg)` }}>↑</b> N · {zoom.toFixed(1)}×
        </div>
        {tool === 'pan' && hover && REGION_BY_ID[hover] && (
          <div className="chart-note">
            {REGION_BY_ID[hover].name} · {blocShortName(state.owners[hover])}
            {candidate ? ` · ${candidate.kind} ${candidate.days}d` : ''}
          </div>
        )}
        {tool === 'plan' && <div className="chart-note">Drag to sketch · no orders issued</div>}
        {tool === 'rotate' && <div className="chart-note">Drag sideways to turn the table</div>}
      </div>
      <div className="chart-tools" role="group" aria-label="Map tools">
        <button
          aria-pressed={tool === 'pan'}
          onClick={() => table.setTool('pan')}
          title="Drag the map or use WASD"
        >
          Pan
        </button>
        <button
          aria-pressed={tool === 'rotate'}
          onClick={() => table.setTool(tool === 'rotate' ? 'pan' : 'rotate')}
          title="Drag to rotate, twist with two fingers or use Q and E"
        >
          Rotate
        </button>
        <button
          aria-pressed={tool === 'plan'}
          data-cue="pencil"
          title="Draw planning arrows. Select Pan to return to orders."
          onClick={() => table.setTool(tool === 'plan' ? 'pan' : 'plan')}
        >
          Plan
        </button>
        {tool === 'plan' ? (
          <>
            <button
              disabled={!table.lines.length}
              onClick={() => table.setLines((ls) => ls.slice(0, -1))}
            >
              Undo
            </button>
            <button disabled={!table.lines.length} onClick={() => table.setLines([])}>
              Clear
            </button>
          </>
        ) : (
          <>
            <button aria-pressed={names} onClick={() => setNames(!names)}>
              Names
            </button>
            <button
              title="Center on selected region (F)"
              data-sound="none"
              onClick={() => table.centerOn()}
            >
              Locate
            </button>
          </>
        )}
        <button title="Return north up (0)" data-sound="none" onClick={table.reset}>
          Reset
        </button>
        <button
          title="Zoom out (−)"
          data-sound="none"
          aria-label="Zoom out"
          disabled={zoom <= 1}
          onClick={() => table.zoom(1 / 1.6)}
        >
          −
        </button>
        <button
          title="Zoom in (+)"
          data-sound="none"
          aria-label="Zoom in"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => table.zoom(1.6)}
        >
          +
        </button>
        <button className="expand-map" aria-pressed={expanded} onClick={expand}>
          {expanded ? 'Close map' : 'Expand'}
        </button>
      </div>
    </>
  )
}
