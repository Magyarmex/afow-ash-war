import { formatCountdown, formatDoomsday } from '../ui/format'

const CENTER = 48
const RADIUS = 37
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function polar(radius: number, angle: number) {
  return {
    x: CENTER + Math.sin(angle) * radius,
    y: CENTER - Math.cos(angle) * radius,
  }
}

export function DoomsdayDial({ minutes }: { minutes: number }) {
  const safeMinutes = Math.max(0, Math.min(60, minutes))
  const progress = safeMinutes / 60
  const minuteAngle = ((60 - safeMinutes) / 60) * Math.PI * 2
  const hourAngle = ((11 + (60 - safeMinutes) / 60) / 12) * Math.PI * 2
  const minuteHand = polar(26, minuteAngle)
  const hourHand = polar(19, hourAngle)

  const ticks = Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * Math.PI * 2
    const inner = polar(index % 3 === 0 ? 29 : 32, angle)
    const outer = polar(RADIUS, angle)
    return (
      <line
        key={index}
        x1={inner.x}
        y1={inner.y}
        x2={outer.x}
        y2={outer.y}
        className={index % 3 === 0 ? 'doomsday-dial__tick doomsday-dial__tick--major' : 'doomsday-dial__tick'}
      />
    )
  })

  return (
    <div
      className={
        safeMinutes <= 5 ? 'doomsday-dial doomsday-dial--critical' : 'doomsday-dial'
      }
      role="img"
      aria-label={`Doomsday Clock at ${formatDoomsday(safeMinutes)}, ${formatCountdown(safeMinutes)}`}
    >
      <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
        <circle className="doomsday-dial__face" cx={CENTER} cy={CENTER} r={RADIUS} />
        <circle
          className="doomsday-dial__remaining"
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          strokeDasharray={`${progress * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          transform={`rotate(-90 ${CENTER} ${CENTER})`}
        />
        {ticks}
        <line
          className="doomsday-dial__hour"
          x1={CENTER}
          y1={CENTER}
          x2={hourHand.x}
          y2={hourHand.y}
        />
        <line
          className="doomsday-dial__minute"
          x1={CENTER}
          y1={CENTER}
          x2={minuteHand.x}
          y2={minuteHand.y}
        />
        <circle className="doomsday-dial__pin" cx={CENTER} cy={CENTER} r="2.4" />
      </svg>
    </div>
  )
}
