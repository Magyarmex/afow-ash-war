import type { ReactElement } from 'react'

export type Bloc = 'atlantic' | 'union' | 'shanghai'

const labels: Record<Bloc, string> = {
  atlantic: 'Atlantic',
  union: 'Union',
  shanghai: 'Shanghai',
}

function AtlanticEmblem() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <circle
        cx="32"
        cy="32"
        r="27"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="7 5"
      />
      <path
        d="M32 6 L37.5 26.5 L58 32 L37.5 37.5 L32 58 L26.5 37.5 L6 32 L26.5 26.5 Z"
        fill="currentColor"
      />
      <path
        d="M32 17 L37 32 L32 47 L27 32 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M12 43 Q20 54 32 57"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M52 43 Q44 54 32 57"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="3" fill="currentColor" />
    </svg>
  )
}

function UnionEmblem() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path
        d="M32 6 L54 19 L54 45 L32 58 L10 45 L10 19 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M32 14 L36 25 L48 25 L38.5 32 L42 43 L32 36 L22 43 L25.5 32 L16 25 L28 25 Z"
        fill="currentColor"
      />
      <path
        d="M20 46 L32 52 L44 46"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M20 51 L32 57 L44 51"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function ShanghaiEmblem() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <circle
        cx="32"
        cy="32"
        r="27"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M18 46 L18 33 L25 25 L39 25 L46 33 L46 46 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M24 46 L24 35 L32 29 L40 35 L40 46"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M32 29 L32 46"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M22 46 L42 46"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="32" cy="22" r="3" fill="currentColor" />
    </svg>
  )
}

const emblems: Record<Bloc, () => ReactElement> = {
  atlantic: AtlanticEmblem,
  union: UnionEmblem,
  shanghai: ShanghaiEmblem,
}

export function BlocEmblems() {
  return (
    <div className="bloc-banners">
      {(Object.keys(labels) as Bloc[]).map((bloc) => {
        const Emblem = emblems[bloc]
        return (
          <div
            key={bloc}
            className={`bloc-banner bloc-banner--${bloc}`}
          >
            <Emblem />
            <span className="bloc-banner__label">{labels[bloc]}</span>
          </div>
        )
      })}
    </div>
  )
}

export function BlocEmblem({ bloc, className }: { bloc: Bloc; className?: string }) {
  const Emblem = emblems[bloc]
  return (
    <span className={className ? `bloc-emblem ${className}` : 'bloc-emblem'} aria-hidden="true">
      <Emblem />
    </span>
  )
}
