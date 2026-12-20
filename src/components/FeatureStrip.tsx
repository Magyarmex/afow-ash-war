import type { ReactElement } from 'react'

type Feature = {
  label: string
  icon: ReactElement
}

const features: Feature[] = [
  {
    label: 'Turn-based geopolitical strategy',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M12 3 21 8 12 13 3 8 Z" />
        <path d="M3 12 12 17 21 12" />
        <path d="M3 16 12 21 21 16" />
      </svg>
    ),
  },
  {
    label: 'Interactive military encyclopedia',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1Z" />
        <path d="M12 6v14" />
      </svg>
    ),
  },
  {
    label: 'Fictional WMD laboratory',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <ellipse cx="12" cy="12" rx="9" ry="3.5" />
        <ellipse
          cx="12"
          cy="12"
          rx="9"
          ry="3.5"
          transform="rotate(60 12 12)"
        />
        <ellipse
          cx="12"
          cy="12"
          rx="9"
          ry="3.5"
          transform="rotate(120 12 12)"
        />
        <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: 'Civilization collapse & Age of Ashes',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M3 20h18" />
        <path d="M5 20v-8h3v8" />
        <path d="M10 20V7h3v13" />
        <path d="M15 20v-6h3v6" />
        <path d="M20 20v-4" />
      </svg>
    ),
  },
]

export function FeatureStrip() {
  return (
    <ul className="feature-strip">
      {features.map((feature) => (
        <li key={feature.label} className="feature-strip__item">
          <span className="feature-strip__icon">{feature.icon}</span>
          <span className="feature-strip__label">{feature.label}</span>
        </li>
      ))}
    </ul>
  )
}
