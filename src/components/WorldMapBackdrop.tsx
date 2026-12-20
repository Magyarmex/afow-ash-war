import { useMemo } from 'react'
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'

export function WorldMapBackdrop() {
  const { land, graticule } = useMemo(() => {
    const topology = world as unknown as {
      objects: { countries: unknown }
    }
    const collection = feature(
      topology as never,
      topology.objects.countries as never,
    ) as never
    const projection = geoNaturalEarth1().fitExtent(
      [
        [30, 30],
        [1170, 570],
      ],
      { type: 'Sphere' } as never,
    )
    const path = geoPath(projection)

    return {
      land: path(collection) ?? '',
      graticule: path(geoGraticule10()) ?? '',
    }
  }, [])

  return (
    <svg
      className="world-map"
      viewBox="0 0 1200 600"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <path className="world-map__graticule" d={graticule} />
      <path className="world-map__land" d={land} />
    </svg>
  )
}
