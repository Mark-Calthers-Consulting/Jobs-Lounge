import {
  PiClipboardText,
  PiClock,
  PiUserCheck,
  PiUserMinus,
} from 'react-icons/pi'
import type {
  ApplicationAnalyticsSummary,
  AnalyticsDaily,
  ApplicationStageTotals,
} from '@/types/types'
import { STAGES } from '../workspaceUi'
import HiringOutcomes from '../HiringOutcomes'
import { calendarDate, chartPoints, count, shortDate } from './reporting'
import { Change, InfoTip, panel, pct, SectionHeading } from './AnalyticsUi'
import { useChartWidth } from './useChartWidth'

const stageColours = ['#94a3b8', '#d89629', '#26816b', '#0e7490', '#bd2435']

export function StageBreakdown({
  stages,
  total,
  id = 'new-application-stages',
  heading = true,
}: {
  stages: ApplicationStageTotals
  total: number
  id?: string
  heading?: boolean
}) {
  return (
    <div className={heading ? panel : ''}>
      {heading ? (
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 id={id} className="text-sm font-semibold text-slate-950">
            Status of new applications
          </h3>
          <InfoTip label="Status of new applications">
            Current status of the {count(total)} applications received in the
            selected period. This is not a historical funnel or a count of
            reviews performed.
          </InfoTip>
        </div>
      ) : null}
      <div
        aria-hidden="true"
        className="mb-3 flex h-3 overflow-hidden rounded-full bg-slate-100"
      >
        {STAGES.map((stage, index) => (
          <span
            key={stage.value}
            style={{
              width: `${pct(stages[stage.value], total)}%`,
              background: stageColours[index],
            }}
          />
        ))}
      </div>
      <dl className="space-y-2 text-xs">
        {STAGES.map((stage, index) => (
          <div key={stage.value} className="flex items-center gap-2">
            <dt className="flex min-w-0 flex-1 items-center gap-2 text-slate-700">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-sm"
                style={{ background: stageColours[index] }}
              />
              {stage.label}
            </dt>
            <dd className="flex items-center gap-3 tabular-nums">
              <strong className="font-semibold text-slate-950">
                {count(stages[stage.value])}
              </strong>
              <span className="w-12 text-right text-slate-500">
                {pct(stages[stage.value], total)}%
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function ReviewBars({ daily }: { daily: AnalyticsDaily }) {
  const points = chartPoints(daily, [])
  const maximum = Math.max(1, ...points.map((point) => point.current))
  const { ref: chartRef, width: chartWidth } = useChartWidth()
  const width = (chartWidth - 60) / Math.max(points.length, 1)
  const ticks =
    points.length <= 7 && chartWidth >= 400
      ? points
      : points.filter(
          (_, index) =>
            index === 0 ||
            index === points.length - 1 ||
            index === Math.floor(points.length / 2),
        )
  return (
    <div className={panel}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-950">
          Daily review activity
        </h3>
        <InfoTip label="Daily review activity">
          Applications with a recorded review status change, counted once each
          day. The same application can appear on multiple days, so daily totals
          can exceed the unique period total. Long ranges are grouped into
          calendar weeks.
        </InfoTip>
      </div>
      {!points.some((point) => point.current) ? (
        <p className="my-6 text-sm text-slate-500">
          No recorded reviews in this period.
        </p>
      ) : (
        <svg
          ref={chartRef}
          viewBox={`0 0 ${chartWidth} 210`}
          className="mt-3 w-full"
          role="img"
          aria-label="Daily review activity: applications reviewed each day"
        >
          {[0, 0.5, 1].map((fraction) => (
            <g key={fraction}>
              <line
                x1="40"
                x2={chartWidth - 12}
                y1={20 + fraction * 140}
                y2={20 + fraction * 140}
                stroke="#e2e8f0"
              />
              <text
                x="32"
                y={24 + fraction * 140}
                fontSize="12"
                fill="#64748b"
                textAnchor="end"
              >
                {new Intl.NumberFormat('en', { notation: 'compact' }).format(
                  Math.round(maximum * (1 - fraction)),
                )}
              </text>
            </g>
          ))}
          {points.map((point, index) => (
            <g key={point.date}>
              <rect
                x={44 + index * width + width * 0.12}
                y={160 - (point.current / maximum) * 140}
                width={Math.max(1, width * 0.76)}
                height={(point.current / maximum) * 140}
                rx="3"
                fill="#184aa2"
              >
                <title>
                  {shortDate(point.date)}: {point.current} reviews
                </title>
              </rect>
              {points.length <= 14 && width >= 20 ? (
                <text
                  x={44 + index * width + width / 2}
                  y={150 - (point.current / maximum) * 140}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="600"
                  fill="#0f172a"
                >
                  {point.current}
                </text>
              ) : null}
            </g>
          ))}
          {ticks.map((point) => (
            <text
              key={point.date}
              x={44 + points.indexOf(point) * width + width / 2}
              y="188"
              textAnchor="middle"
              fontSize="12"
              fill="#64748b"
            >
              {shortDate(point.date)}
            </text>
          ))}
        </svg>
      )}
      <details className="mt-2 text-xs">
        <summary className="cursor-pointer font-semibold text-[#184aa2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]">
          View daily review counts
        </summary>
        <div className="mt-2 max-h-56 overflow-auto">
          <table className="w-full text-left">
            <caption className="sr-only">Daily review activity data</caption>
            <thead>
              <tr>
                <th scope="col" className="py-2">
                  Date
                </th>
                <th scope="col" className="py-2 text-right">
                  Reviewed
                </th>
              </tr>
            </thead>
            <tbody>
              {daily.map((day) => (
                <tr key={day.date} className="border-t border-slate-100">
                  <th scope="row" className="py-2 font-normal">
                    {calendarDate(day.date)}
                  </th>
                  <td className="py-2 text-right tabular-nums">
                    {count(day.count)}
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

export default function ApplicationReviews({
  report,
}: {
  report: ApplicationAnalyticsSummary
}) {
  const reviews = report.recruitment.reviews
  return (
    <section aria-labelledby="application-reviews-heading">
      <SectionHeading
        id="application-reviews-heading"
        title="Application reviews"
        icon={PiClipboardText}
        info="Review work performed during the selected period, including older submissions. Counts use recorded staff status changes; older activity without a log is not reconstructed."
      />
      {!reviews ? (
        <div className={panel}>
          <p className="text-sm text-slate-500">
            Review activity is unavailable. Refresh after the analytics update
            is deployed.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
            <h3 className="flex items-center gap-1 text-sm font-semibold text-slate-950">
              Applications reviewed
              <InfoTip label="Applications reviewed">
                Each application is counted once per period if staff move it to
                In review, Shortlisted, Hired or Rejected. Notes, priority changes and
                undo actions are excluded.
              </InfoTip>
            </h3>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <strong className="text-4xl font-semibold tabular-nums text-slate-950">
                {count(reviews.current)}
              </strong>
              <Change value={reviews} />
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {count(reviews.previous)} in comparison period
            </p>
            <div
              aria-hidden="true"
              className="mb-4 mt-6 flex h-3 overflow-hidden rounded-full bg-slate-200"
            >
              <span
                className="bg-[#184aa2]"
                style={{ width: `${reviews.receivedThisPeriod.percentage}%` }}
              />
              <span
                className="bg-blue-200"
                style={{ width: `${reviews.receivedEarlier.percentage}%` }}
              />
            </div>
            <dl className="space-y-3 text-xs">
              {[
                [
                  'Received this period',
                  reviews.receivedThisPeriod,
                  'bg-[#184aa2]',
                ],
                ['Received earlier', reviews.receivedEarlier, 'bg-blue-200'],
              ].map(([label, value, colour]) => {
                const metric = value as { count: number; percentage: number }
                return (
                  <div
                    key={String(label)}
                    className="flex flex-wrap items-center justify-between gap-2"
                  >
                    <dt className="flex items-center gap-2 text-slate-700">
                      <span
                        aria-hidden="true"
                        className={`size-2 rounded-sm ${colour}`}
                      />
                      {String(label)}
                    </dt>
                    <dd className="flex gap-3 tabular-nums">
                      <strong>{count(metric.count)}</strong>
                      <span className="text-slate-500">
                        {metric.percentage}%
                      </span>
                    </dd>
                  </div>
                )
              })}
            </dl>
          </div>
          <div className="min-w-0 space-y-3">
            <dl className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  label: 'Applications shortlisted',
                  value: count(reviews.shortlisted),
                  Icon: PiUserCheck,
                  colour: 'text-emerald-700',
                  info: 'Unique applications moved to Shortlisted during the period. An application can also have been rejected or otherwise reviewed during the same period.',
                },
                {
                  label: 'Applications rejected',
                  value: count(reviews.rejected),
                  Icon: PiUserMinus,
                  colour: 'text-red-700',
                  info: 'Unique applications moved to Rejected during the period, regardless of when they were received.',
                },
                {
                  label: 'Average time to first review',
                  value:
                    reviews.averageFirstReviewDays === null
                      ? '—'
                      : `${new Intl.NumberFormat('en-NG', { maximumFractionDigits: 1 }).format(reviews.averageFirstReviewDays)} days`,
                  Icon: PiClock,
                  colour: 'text-[#003B6D]',
                  info: `Time from submission to the first recorded review, for first reviews in this period. Based on ${count(reviews.firstReviewSamples)} applications; unlogged historical reviews are not inferred.`,
                },
              ].map(({ label, value, Icon, colour, info }) => (
                <div key={label} className={panel}>
                  <dt className="flex items-start gap-2 text-xs text-slate-700">
                    <Icon
                      aria-hidden="true"
                      className={`size-5 shrink-0 ${colour}`}
                    />
                    <span>
                      {label}
                      <InfoTip label={label}>{info}</InfoTip>
                    </span>
                  </dt>
                  <dd className="mt-2 text-2xl font-semibold tabular-nums text-slate-950">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="grid gap-3 sm:grid-cols-2">
              <ReviewBars daily={reviews.daily} />
              <StageBreakdown
                stages={report.recruitment.applications.currentStages}
                total={report.recruitment.applications.current}
              />
            </div>
          </div>
        </div>
      )}
      <HiringOutcomes period={report.recruitment.hiring} />
    </section>
  )
}
