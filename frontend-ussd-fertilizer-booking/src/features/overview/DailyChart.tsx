import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n'
import { compact } from '../../lib/format'
import { ticks } from '../../lib/ticks'

const HEIGHT = 240
const TOP = 12
const BOTTOM = 28
const LEFT = 48
const PLOT = HEIGHT - TOP - BOTTOM

interface Props {
  title: string
  /** One value per day, oldest first. */
  data: { date: string; value: number }[]
  format: (value: number) => string
}

/** A column with rounded top corners and a square foot on the axis. */
function column(x: number, y: number, width: number, height: number) {
  const r = Math.min(4, width / 2, height)
  return `M${x} ${y + height}v${r - height}q0 ${-r} ${r} ${-r}h${width - 2 * r}q${r} 0 ${r} ${r}v${height - r}z`
}

/** One column per day. Point at a day, or use the arrow keys, for its value. */
export function DailyChart({ title, data, format }: Props) {
  const { t, day } = useI18n()
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<number | null>(null)

  // Draw at the real width, so text keeps its size on every screen.
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    )
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])

  const max = Math.max(...data.map(({ value }) => value))
  const axis = ticks(max)
  const top = axis[axis.length - 1]
  const band = Math.max(0, width - LEFT) / data.length
  const bar = Math.max(1, Math.min(24, band - 2))
  const y = (value: number) => TOP + PLOT - (value / top) * PLOT
  // Name as many days as fit, always including today.
  const every = Math.ceil(64 / Math.max(band, 1))
  const current = active === null ? null : data[active]

  function onKeyDown(event: React.KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!move) return
    event.preventDefault()
    const from = active ?? (move === 1 ? -1 : data.length)
    setActive(Math.min(data.length - 1, Math.max(0, from + move)))
  }

  return (
    <div>
      <div
        ref={box}
        role="group"
        tabIndex={0}
        aria-label={title}
        className="relative"
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
      >
        <svg width={width} height={HEIGHT} aria-hidden="true" className="block">
          {axis.map((value) => (
            <g key={value}>
              <line
                x1={LEFT}
                x2={width}
                y1={y(value)}
                y2={y(value)}
                className="stroke-line"
              />
              <text
                x={LEFT - 8}
                y={y(value) + 4}
                textAnchor="end"
                className="fill-muted text-[13px] tabular-nums"
              >
                {compact(value)}
              </text>
            </g>
          ))}
          {data.map(({ date, value }, index) => {
            const start = LEFT + index * band
            const fromEnd = data.length - 1 - index
            return (
              <g key={date} onPointerEnter={() => setActive(index)}>
                {/* The whole band reacts, not only the thin column. */}
                <rect
                  x={start}
                  y={TOP}
                  width={band}
                  height={PLOT}
                  className={index === active ? 'fill-soft' : 'fill-transparent'}
                />
                {value > 0 && (
                  <path
                    d={column(
                      start + (band - bar) / 2,
                      y(value),
                      bar,
                      TOP + PLOT - y(value),
                    )}
                    className="fill-chart"
                  />
                )}
                {fromEnd % every === 0 && start + band / 2 > LEFT + 20 && (
                  <text
                    x={Math.min(start + band / 2, width - 22)}
                    y={HEIGHT - 8}
                    textAnchor="middle"
                    className="fill-muted text-[13px]"
                  >
                    {day(date)}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
        {max === 0 && (
          <p className="absolute inset-0 grid place-items-center pb-6 pl-12 text-center text-muted">
            {t('overview.chartEmpty')}
          </p>
        )}
        {current && active !== null && (
          <p
            role="status"
            style={{
              left: Math.min(
                Math.max(LEFT + (active + 0.5) * band, 70),
                width - 70,
              ),
            }}
            className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-line bg-card px-3 py-1.5 text-center text-sm whitespace-nowrap shadow-md"
          >
            <strong className="block text-base">{format(current.value)}</strong>
            {day(current.date)}
          </p>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="inline-block py-1 font-semibold text-muted">
          {t('overview.asTable')}
        </summary>
        <div className="mt-2 max-h-64 overflow-y-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line">
                <th className="py-1.5">{t('overview.date')}</th>
                <th className="py-1.5 text-right">{title}</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().map(({ date, value }) => (
                <tr key={date} className="border-b border-line">
                  <td className="py-1.5">{day(date)}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {format(value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
