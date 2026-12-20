import { useMemo } from 'react'
import { geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'

export function WarGlobe() {
  const { land, graticule, sphere } = useMemo(() => {
    const topology = world as unknown as {
      objects: { countries: unknown }
    }
    const collection = feature(
      topology as never,
      topology.objects.countries as never,
    ) as never
    const projection = geoOrthographic()
      .rotate([-25, -18])
      .scale(220)
      .translate([300, 300])
      .clipAngle(90)
    const path = geoPath(projection)

    return {
      land: path(collection) ?? '',
      graticule: path(geoGraticule10()) ?? '',
      sphere: path({ type: 'Sphere' } as never) ?? '',
    }
  }, [])

  return (
    <div className="war-globe" aria-hidden="true">
      <div className="war-globe__glow" />
      <svg
        className="war-globe__svg"
        viewBox="0 0 600 600"
        focusable="false"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="globe-ocean" cx="42%" cy="34%" r="78%">
            <stop offset="0%" stopColor="#1c3032" />
            <stop offset="58%" stopColor="#0c1415" />
            <stop offset="100%" stopColor="#050707" />
          </radialGradient>
          <linearGradient id="globe-land" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#efe6cf" />
            <stop offset="55%" stopColor="#d9c69d" />
            <stop offset="82%" stopColor="#c98d4d" />
            <stop offset="100%" stopColor="#9f3a2b" />
          </linearGradient>
          <radialGradient id="globe-horizon" cx="50%" cy="82%" r="55%">
            <stop offset="0%" stopColor="#d46a36" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#b43b2c" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#b43b2c" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse
          cx="300"
          cy="300"
          rx="286"
          ry="112"
          transform="rotate(-24 300 300)"
          fill="none"
          stroke="rgba(231, 223, 200, 0.22)"
          strokeWidth="1.4"
          strokeDasharray="2 7"
        />

        <path
          d={sphere}
          fill="url(#globe-ocean)"
          stroke="rgba(231, 223, 200, 0.36)"
          strokeWidth="1.6"
        />
        <path
          d={graticule}
          fill="none"
          stroke="rgba(212, 154, 58, 0.24)"
          strokeWidth="0.8"
        />
        <path
          d={land}
          fill="url(#globe-land)"
          stroke="rgba(13, 15, 13, 0.5)"
          strokeWidth="0.8"
        />
        <circle cx="300" cy="300" r="220" fill="url(#globe-horizon)" />

        <g transform="translate(92 92) rotate(-28)">
          <rect
            x="-42"
            y="-11"
            width="26"
            height="22"
            fill="rgba(231, 223, 200, 0.72)"
          />
          <rect
            x="16"
            y="-11"
            width="26"
            height="22"
            fill="rgba(231, 223, 200, 0.72)"
          />
          <rect
            x="-14"
            y="-7"
            width="28"
            height="14"
            fill="rgba(212, 154, 58, 0.92)"
          />
          <circle cx="0" cy="0" r="5" fill="#0d0f0d" />
          <line
            x1="-16"
            y1="0"
            x2="-42"
            y2="0"
            stroke="rgba(231, 223, 200, 0.5)"
            strokeWidth="1"
          />
          <line
            x1="16"
            y1="0"
            x2="42"
            y2="0"
            stroke="rgba(231, 223, 200, 0.5)"
            strokeWidth="1"
          />
        </g>

        <g transform="translate(512 118) rotate(18)">
          <ellipse
            cx="0"
            cy="0"
            rx="34"
            ry="12"
            fill="none"
            stroke="rgba(231, 223, 200, 0.55)"
            strokeWidth="2"
          />
          <rect
            x="-6"
            y="-26"
            width="12"
            height="52"
            fill="rgba(231, 223, 200, 0.5)"
          />
          <line
            x1="-34"
            y1="0"
            x2="34"
            y2="0"
            stroke="rgba(212, 154, 58, 0.6)"
            strokeWidth="1"
          />
          <line
            x1="0"
            y1="-12"
            x2="0"
            y2="12"
            stroke="rgba(212, 154, 58, 0.6)"
            strokeWidth="1"
          />
        </g>
      </svg>
    </div>
  )
}
