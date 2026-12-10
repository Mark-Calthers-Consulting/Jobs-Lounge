import type { AnalyticsDaily } from '@/types/types'
import {
  calendarDate,
  chartPoints,
  count,
  lineCoordinates,
  pairedDaily,
} from './reporting'
import { InfoTip, panel } from './AnalyticsUi'
import { useChartWidth } from './useChartWidth'

export default function ActivityTrend({
  title,
  id,
  daily,
  previousDaily,
  current,
  previous,
  colour = '#184aa2',
}: {
  title: string
  id: string
  daily: AnalyticsDaily
  previousDaily: AnalyticsDaily
  current: number
  previous: number
  colour?: string
}) {
  const points = chartPoints(daily, previousDaily)
  const { ref, width } = useChartWidth()
  const plotWidth = width - 72
  const highest = Math.max(
    1,
    ...points.flatMap((point) => [point.current ?? 0, point.previous ?? 0]),
  )
  const x = (index: number) =>
    points.length === 1
      ? plotWidth / 2
      : (index / (points.length - 1)) * plotWidth
  return (
    <section aria-labelledby={`${id}-heading`} className={panel}>
      <div className="flex items-center gap-1">
        <h3
          id={`${id}-heading`}
          className="text-base font-semibold text-slate-950"
        >
          {title}
        </h3>
        <InfoTip label={title}>
          Periods align by elapsed day. If either range exceeds 62 days, each
          series uses its own calendar weeks, aligned by position. First and
          last weeks may be partial. Exact dates and daily counts remain in the
          table and CSV.
        </InfoTip>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">
        {count(current)} selected · {count(previous)} comparison
      </p>
      {!current && !previous ? (
        <p className="my-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
          No activity in either period.
        </p>
      ) : (
        <svg
          ref={ref}
          viewBox={`0 0 ${width} 220`}
          className="mt-2 w-full"
          role="img"
          aria-labelledby={`${id}-chart-title ${id}-chart-description`}
        >
          <title id={`${id}-chart-title`}>
            {title}: selected and comparison periods
          </title>
          <desc id={`${id}-chart-description`}>
            {current} compared with {previous}. Exact counts are available in
            the daily data table.
          </desc>
          {[0, 0.5, 1].map((fraction) => (
            <g key={fraction}>
              <line
                x1="48"
                x2={width - 24}
                y1={24 + 144 * fraction}
                y2={24 + 144 * fraction}
                stroke="#e2e8f0"
              />
              <text
                x="38"
                y={28 + 144 * fraction}
                textAnchor="end"
                fontSize="12"
                fill="#64748b"
              >
                {new Intl.NumberFormat('en', { notation: 'compact' }).format(
                  Math.round(highest * (1 - fraction)),
                )}
              </text>
            </g>
          ))}
          <g transform="translate(48 24)">
            <polyline
              points={lineCoordinates(
                points.map((point) => point.previous),
                plotWidth,
                144,
                highest,
              )}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
            <polyline
              points={lineCoordinates(
                points.map((point) => point.current),
                plotWidth,
                144,
                highest,
              )}
              fill="none"
              stroke={colour}
              strokeWidth="3"
            />
            {points.map((point, index) =>
              point.current === null ? null : (
                <g key={point.date}>
                  <circle
                    cx={x(index)}
                    cy={144 - (point.current / highest) * 144}
                    r="3.5"
                    fill="white"
                    stroke={colour}
                    strokeWidth="2"
                  >
                    <title>
                      Selected period: {calendarDate(point.selected!.from)} to{' '}
                      {calendarDate(point.selected!.through)}:{' '}
                      {count(point.current)}
                      {point.weekly && point.selected!.days < 7
                        ? ` · partial week (${point.selected!.days} days)`
                        : ''}
                    </title>
                  </circle>
                  {points.length <= 14 && plotWidth / points.length >= 30 ? (
                    <text
                      x={x(index)}
                      y={132 - (point.current / highest) * 144}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="600"
                      fill={colour}
                    >
                      {count(point.current)}
                    </text>
                  ) : null}
                </g>
              ),
            )}
            {points.map((point, index) =>
              point.previous === null ? null : (
                <circle
                  key={`comparison-${index}`}
                  cx={x(index)}
                  cy={144 - (point.previous / highest) * 144}
                  r={
                    points.filter((entry) => entry.previous !== null).length ===
                    1
                      ? 3
                      : 1.5
                  }
                  fill="white"
                  stroke="#94a3b8"
                  strokeWidth="2"
                >
                  <title>
                    Comparison period: {calendarDate(point.comparison!.from)} to{' '}
                    {calendarDate(point.comparison!.through)}:{' '}
                    {count(point.previous)}
                    {point.weekly && point.comparison!.days < 7
                      ? ` · partial week (${point.comparison!.days} days)`
                      : ''}
                  </title>
                </circle>
              ),
            )}
          </g>
          {points.map((point, index) =>
            (points.length <= 7 && width >= 450) ||
            index === 0 ||
            index === points.length - 1 ||
            index === Math.floor(points.length / 2) ? (
              <text
                key={point.date}
                x={48 + x(index)}
                y="195"
                textAnchor={
                  index === 0
                    ? 'start'
                    : index === points.length - 1
                      ? 'end'
                      : 'middle'
                }
                fontSize="12"
                fill="#64748b"
              >
                {point.label}
              </text>
            ) : null,
          )}
        </svg>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex gap-3 text-slate-600" aria-hidden="true">
          <span className="inline-flex items-center gap-1">
            <span className="w-4 border-t-2" style={{ borderColor: colour }} />
            Selected period
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-4 border-t-2 border-dashed border-slate-400" />
            Comparison period
          </span>
        </div>
      </div>
      {points[0]?.weekly ? (
        <p className="mt-2 text-xs text-slate-500">
          Calendar week totals. First and last weeks may be partial; points show
          their actual dates.
        </p>
      ) : null}
      <details className="mt-3 border-t border-slate-100 pt-2">
        <summary className="w-fit cursor-pointer text-xs font-semibold text-[#184aa2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]">
          View daily breakdown<span className="sr-only">: {title}</span>
        </summary>
        <div className="mt-3 max-h-64 overflow-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">{title} daily data</caption>
            <thead className="text-slate-500">
              <tr>
                <th scope="col" className="py-2">
                  Selected date
                </th>
                <th scope="col">Count</th>
                <th scope="col">Comparison date</th>
                <th scope="col">Count</th>
              </tr>
            </thead>
            <tbody>
              {pairedDaily(daily, previousDaily).map(
                ({ selected: day, comparison }, index) => (
                  <tr key={index} className="border-t border-slate-100">
                    <th scope="row" className="py-2 font-normal">
                      {day ? calendarDate(day.date) : '—'}
                    </th>
                    <td>{day ? count(day.count) : '—'}</td>
                    <td>{comparison ? calendarDate(comparison.date) : '—'}</td>
                    <td>{comparison ? count(comparison.count) : '—'}</td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
