import { useMemo, type KeyboardEvent } from 'react'
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { Feature, FeatureCollection } from 'geojson'
import world from 'world-atlas/countries-110m.json'
import { REGIONS } from '../data/regions'
import { COUNTRY_REGION, REGION_COORDS } from '../data/worldRegions'
import type { GameState, RegionId } from '../engine/types'
import { blocShortName, ownerClass } from '../ui/format'
import { playCue } from '../ui/audio'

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

interface WorldMapProps {
  state: GameState
  selectedRegionId: RegionId | null
  onSelectRegion: (regionId: RegionId) => void
}

export function WorldMap({ state, selectedRegionId, onSelectRegion }: WorldMapProps) {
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
      paths.set(
        regionId,
        path({ type: 'FeatureCollection', features } as never) ?? '',
      )
    }

    const markers = REGIONS.map((region) => {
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

  const select = (regionId: RegionId) => onSelectRegion(regionId)
  const onKeyDown = (
    event: KeyboardEvent<SVGPathElement>,
    regionId: RegionId,
    index: number,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      select(regionId)
      playCue('select')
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
    select(next.id)
    playCue('select')
    requestAnimationFrame(() => {
      document
        .querySelector<SVGPathElement>(`path.map-region[data-region-id="${next.id}"]`)
        ?.focus()
    })
  }

  return (
    <svg
      className="war-map"
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      role="group"
      aria-label="World map with forty-eight selectable regions"
    >
      <title>AFOW world map. Select a region on the map or in the region index.</title>
      <defs>
        <radialGradient id="war-map-ocean" cx="50%" cy="42%" r="75%">
          <stop offset="0%" stopColor="#172422" />
          <stop offset="65%" stopColor="#0d1514" />
          <stop offset="100%" stopColor="#080c0b" />
        </radialGradient>
      </defs>

      <path className="war-map__sphere" d={map.sphere} fill="url(#war-map-ocean)" />
      <path className="war-map__graticule" d={map.graticule} />
      <path className="war-map__unclaimed" d={map.unclaimed} />

      <g>
        {REGIONS.map((region, index) => {
          const d = map.paths.get(region.id)
          if (!d) return null
          const owner = state.regions[region.id]?.owner ?? region.owner
          const selected = selectedRegionId === region.id
          return (
            <path
              key={region.id}
              d={d}
              data-region-id={region.id}
              className={[
                'map-region',
                ownerClass(owner),
                owner === state.playerBloc ? 'is-player' : '',
                selected ? 'is-selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              role="button"
              tabIndex={selected || (!selectedRegionId && index === 0) ? 0 : -1}
              data-cue="select"
              aria-label={`${region.name}, ${blocShortName(owner)}${selected ? ', selected' : ''}`}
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
          const owner = state.regions[marker.id]?.owner ?? region.owner
          const selected = selectedRegionId === marker.id
          return (
            <g
              key={marker.id}
              data-region-id={marker.id}
              aria-hidden="true"
              data-cue="select"
              className={[
                'map-marker',
                ownerClass(owner),
                owner === state.playerBloc ? 'is-player' : '',
                selected ? 'is-selected' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              transform={`translate(${marker.x} ${marker.y})`}
              onClick={() => select(marker.id)}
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
    </svg>
  )
}
