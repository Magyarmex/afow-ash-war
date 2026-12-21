const paths = {
  flag: 'M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  resume: 'M6 3l14 9-14 9Z',
  guide: 'M2 6l10-4 10 4-10 5Zm3 2v7q7 6 14 0V8m3-2v10',
  archive: 'M2 4h20v4H2ZM4 8v12h16V8m-11 4h6',
  lab: 'M8 3h8M10 3v7L3 20q0 1 1 1h16q1 0 1-1l-7-10V3M7 15h10',
  book: 'M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-6-1-10 2v15',
  next: 'M9 5l7 7-7 7',
  arrow: 'M3 12h18m-7-7 7 7-7 7',
  settings: 'M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11M9 4h4v4H9Zm5 6h4v4h-4Zm-8 6h4v4H6Z',
  full: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink: 'M9 4v5H4m11-5v5h5M4 15h5v5m11-5h-5v5',
  industry: 'M2 21V10l7-4v5l7-5v5h6v10ZM18 10l1-7h2l1 8M5 16h2m3 0h2m3 0h2',
  diplomacy: 'M12 2a10 10 0 1 0 .01 0M2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
  design: 'M3 21l3-6L18 3l3 3L9 18ZM3 21h18M14 7l3 3',
  log: 'M4 3h16v18H4ZM8 8h8m-8 4h8m-8 4h4',
  aim: 'M12 4a8 8 0 1 0 .01 0M12 1v7m0 8v7M1 12h7m8 0h7',
  army: 'M2 5h20v14H2ZM2 5l20 14M22 5 2 19',
  pause: 'M8 4v16m8-16v16',
  back: 'M21 12H3m7-7-7 7 7 7',
}
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      className="symbol"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export function Insignia() {
  return (
    <svg className="insignia" viewBox="0 0 52 36" fill="currentColor" aria-hidden="true">
      <path d="M26 0 41 32l-15-9-15 9ZM0 6h19l-2 5H5Zm7 8h9l-2 5h-3ZM52 6H33l2 5h12Zm-7 8h-9l2 5h3ZM26 27l6 4-6 5-6-5Z" />
    </svg>
  )
}
