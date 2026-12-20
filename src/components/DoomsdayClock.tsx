const CENTER = 160
const RADIUS = 146

function polar(radius: number, angle: number) {
  return {
    x: CENTER + Math.sin(angle) * radius,
    y: CENTER - Math.cos(angle) * radius,
  }
}

function arcPath(radius: number, from: number, to: number) {
  const start = polar(radius, from)
  const end = polar(radius, to)
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y}`
}

export function DoomsdayClock() {
  const ticks = Array.from({ length: 60 }, (_, index) => {
    const angle = (index / 60) * Math.PI * 2
    const isHour = index % 5 === 0
    const inner = polar(isHour ? 126 : 134, angle)
    const outer = polar(RADIUS, angle)

    return (
      <line
        key={index}
        className={isHour ? 'clock__tick clock__tick--hour' : 'clock__tick'}
        x1={inner.x}
        y1={inner.y}
        x2={outer.x}
        y2={outer.y}
      />
    )
  })

  const minuteAngle = (57 / 60) * Math.PI * 2
  const hourAngle = ((11 + 57 / 60) / 12) * Math.PI * 2
  const minuteEnd = polar(108, minuteAngle)
  const hourEnd = polar(72, hourAngle)
  const finalMinutes = arcPath(
    118,
    (57 / 60) * Math.PI * 2,
    Math.PI * 2,
  )

  return (
    <div className="clock">
      <svg
        className="clock__svg"
        viewBox="0 0 320 320"
        role="img"
        aria-label="Doomsday Clock at 11:57, three minutes to midnight"
      >
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="rgba(13, 15, 13, 0.025)"
          stroke="rgba(13, 15, 13, 0.36)"
          strokeWidth="1.2"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r="118"
          fill="none"
          stroke="rgba(13, 15, 13, 0.12)"
          strokeWidth="0.8"
        />
        {ticks}
        <path
          d={finalMinutes}
          fill="none"
          stroke="var(--red)"
          strokeWidth="5"
          strokeLinecap="butt"
        />
        <line
          x1={CENTER}
          y1={CENTER}
          x2={hourEnd.x}
          y2={hourEnd.y}
          stroke="var(--ink)"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <line
          x1={CENTER}
          y1={CENTER}
          x2={minuteEnd.x}
          y2={minuteEnd.y}
          stroke="var(--red)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx={CENTER} cy={CENTER} r="4.2" fill="var(--red)" />
      </svg>
      <div className="clock__readout">
        <span className="clock__time">11:57</span>
        <span className="clock__caption">T-minus 00:03:00</span>
      </div>
    </div>
  )
}
