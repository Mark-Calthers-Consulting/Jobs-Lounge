'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import {
  PiArrowsClockwise,
  PiCalendarBlank,
  PiCaretDown,
  PiCaretLeft,
  PiCaretRight,
  PiChartBar,
  PiDownloadSimple,
  PiFileText,
  PiStack,
  PiUserPlus,
  PiUsers,
  PiWarningCircle,
} from 'react-icons/pi'
import { useApplicationAnalyticsSummary } from '@/hooks/useApplicationWorkspace'
import {
  downloadRecruitmentAnalytics,
  saveDownloadedFile,
} from '@/api/applicationWorkspace'
import type {
  AnalyticsPeriodSelection,
  ApplicationAnalyticsSummary as Summary,
} from '@/types/types'
import ActivityTrend from './analytics/ActivityTrend'
import ApplicationReviews from './analytics/ApplicationReviews'
import VacancyPerformance from './analytics/VacancyPerformance'
import {
  action,
  control,
  InfoTip,
  Metric,
  panel,
  pct,
  SectionHeading,
} from './analytics/AnalyticsUi'
import {
  calendarDate,
  calendarTotalCaption,
  count,
  shiftDay,
  validRange,
} from './analytics/reporting'
import { formatDateInTimeZone } from '@/utils/dateTime'

function PlatformOverview({ report }: { report: Summary }) {
  const candidates = report.recruitment.candidates
  return (
    <section aria-labelledby="platform-overview-heading" className={panel}>
      <SectionHeading
        id="platform-overview-heading"
        title="Platform overview"
        icon={PiStack}
        info="Current snapshots across the platform, independent of the reporting period. This week starts Monday; reporting weeks run Friday–Thursday."
      />
      <p className="mb-3 text-xs text-slate-500">
        Current platform totals · not affected by the date filter
        <span className="mt-1 block">
          As of{' '}
          {formatDateInTimeZone(report.generatedAt, report.timeZone, {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}{' '}
          ({report.timeZone})
        </span>
      </p>
      <dl className="space-y-2">
        {[
          {
            label: 'Registered candidates',
            value: candidates.registered,
            rate: null,
          },
          {
            label: 'Completed profiles',
            value: candidates.profilesComplete,
            rate: pct(candidates.profilesComplete, candidates.registered),
          },
          {
            label: 'Candidates who have applied',
            value: candidates.everApplied,
            rate: pct(candidates.everApplied, candidates.registered),
          },
        ].map((item) => (
          <div
            className="rounded-lg border border-slate-100 px-3 py-2"
            key={item.label}
          >
            <div className="flex items-center justify-between gap-2">
              <dt className="text-sm text-slate-600">{item.label}</dt>
              <dd className="text-lg font-semibold tabular-nums">
                {count(item.value)}
              </dd>
            </div>
            {item.rate !== null ? (
              <>
                <p className="mt-1 text-xs text-slate-500">
                  {item.rate}% of registered candidates
                </p>
                <div
                  aria-hidden="true"
                  className="mt-2 h-1.5 overflow-hidden rounded bg-slate-100"
                >
                  <div
                    className="h-full rounded bg-[#184aa2]"
                    style={{ width: `${Math.min(item.rate, 100)}%` }}
                  />
                </div>
              </>
            ) : null}
          </div>
        ))}
      </dl>
      <h3 className="mb-2 mt-4 text-sm font-semibold text-slate-950">
        Application totals
      </h3>
      <p className="mb-3 text-xs text-slate-500">
        Calendar totals, including today through the last update.
      </p>
      <dl className="grid grid-cols-2 gap-2">
        {(
          [
            ['Today', 'today'],
            ['This week · Mon–Sun', 'week'],
            ['This month', 'month'],
            ['All time', 'allTime'],
          ] as const
        ).map(([label, key]) => (
          <div
            key={label}
            className="rounded-lg border border-slate-100 px-3 py-2"
          >
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">
              {count(report.applications[key])}
              <span className="mt-1 block text-xs font-normal text-slate-500">
                {calendarTotalCaption(report, key)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function NeedsAttention({ report }: { report: Summary }) {
  return (
    <section aria-labelledby="needs-attention-heading" className={panel}>
      <SectionHeading
        id="needs-attention-heading"
        title="Needs attention"
        icon={PiWarningCircle}
        info="Current workload across all records, independent of the reporting period. Awaiting review means the current application status is pending. Vacancies without applications have none over their lifetime and are open and not archived."
      />
      <div className="space-y-2">
        {[
          {
            label: 'Awaiting review for over 7 days',
            count: report.recruitment.workload.pendingOlderThanSevenDays,
            href: '/admin-center/applications/inbox?status=pending&sort=oldest',
            action: 'Open review queue',
          },
          {
            label: 'Open vacancies without applications',
            count: report.recruitment.workload.openVacanciesWithoutApplications,
            href: '/admin-center/applications/by-vacancy?view=open',
            action: 'View open vacancies',
          },
        ].map((item) => (
          <Link
            key={item.label}
            href={item.href}
            aria-label={`${item.label}: ${count(item.count)}. ${item.action}`}
            className="flex items-center gap-2 rounded-lg border border-slate-100 px-3 py-3 hover:border-blue-200 hover:bg-blue-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]"
          >
            <span className="flex-1 text-sm text-slate-700">{item.label}</span>
            <strong className="text-xl tabular-nums text-slate-950">
              {count(item.count)}
            </strong>
            <PiCaretRight
              aria-hidden="true"
              className="shrink-0 text-[#003B6D]"
            />
          </Link>
        ))}
      </div>
    </section>
  )
}

export default function ApplicationAnalyticsSummary() {
  const [draft, setDraft] = useState<AnalyticsPeriodSelection>({
    preset: 'last30',
    includeToday: true,
  })
  const [applied, setApplied] = useState<AnalyticsPeriodSelection>({
    preset: 'last30',
    includeToday: true,
  })
  const [includeToday, setIncludeToday] = useState(true)
  const [singleDay, setSingleDay] = useState(false)
  const rollingPeriod = ['last7', 'last30', 'last90'].includes(
    draft.preset || '',
  )
  const [validation, setValidation] = useState('')
  const [exportError, setExportError] = useState('')
  const [exporting, setExporting] = useState<'pdf' | 'csv' | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const exportRef = useRef<HTMLDivElement>(null)
  const analytics = useApplicationAnalyticsSummary(applied)
  const report = analytics.data
  const today = report
    ? new Intl.DateTimeFormat('en-CA', { timeZone: report.timeZone }).format(
        new Date(),
      )
    : ''
  const unequal = Boolean(
    report &&
    report.recruitment.period.dayCount !==
      (report.recruitment.period.previousDayCount ||
        report.recruitment.period.dayCount),
  )
  const dirty = JSON.stringify(draft) !== JSON.stringify(applied)
  const unavailable =
    dirty ||
    analytics.isFetching ||
    analytics.isLoading ||
    analytics.isError ||
    !report ||
    Boolean(exporting)
  const fixedSelection: AnalyticsPeriodSelection | undefined = report
    ? {
        preset: 'custom',
        from: report.recruitment.period.fromDate,
        to: report.recruitment.period.throughDate,
        comparison: 'custom',
        compareFrom: report.recruitment.period.previousFromDate,
        compareTo: report.recruitment.period.previousThroughDate,
      }
    : undefined
  useEffect(() => {
    if (!exportOpen) return
    const close = (event: PointerEvent) => {
      if (!exportRef.current?.contains(event.target as Node))
        setExportOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [exportOpen])
  const choose = (selection: AnalyticsPeriodSelection, immediate = false) => {
    const compare =
      draft.comparison === 'custom'
        ? {
            comparison: 'custom' as const,
            compareFrom: draft.compareFrom,
            compareTo: draft.compareTo,
          }
        : {}
    const next = { ...selection, ...compare }
    const comparisonDirty =
      draft.comparison !== applied.comparison ||
      draft.compareFrom !== applied.compareFrom ||
      draft.compareTo !== applied.compareTo
    setDraft(next)
    if (selection.preset !== 'custom') setSingleDay(false)
    setValidation('')
    setExportError('')
    if (
      (selection.preset !== 'custom' || immediate) &&
      !comparisonDirty &&
      (next.comparison !== 'custom' ||
        validRange(next.compareFrom, next.compareTo, today))
    )
      setApplied(next)
  }
  const apply = (event: React.FormEvent) => {
    event.preventDefault()
    if (
      (draft.preset === 'custom' && !validRange(draft.from, draft.to, today)) ||
      (draft.comparison === 'custom' &&
        !validRange(draft.compareFrom, draft.compareTo, today))
    ) {
      setValidation(
        'Choose a valid date range of up to 366 days, ending no later than today.',
      )
      return
    }
    setValidation('')
    setExportError('')
    setApplied({ ...draft })
  }
  const exportReport = async (format: 'pdf' | 'csv') => {
    if (unavailable || !report || !fixedSelection) return
    setExportOpen(false)
    setExporting(format)
    setExportError('')
    try {
      if (format === 'pdf') {
        const { downloadRecruitmentPdf } =
          await import('./analytics/RecruitmentPdf')
        await downloadRecruitmentPdf(report)
      } else
        saveDownloadedFile(await downloadRecruitmentAnalytics(fixedSelection))
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : 'The report could not be downloaded. Please try again.',
      )
    } finally {
      setExporting(null)
    }
  }
  const closeExportOnEscape = (
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (event.key !== 'Escape') return
    setExportOpen(false)
    exportRef.current
      ?.querySelector<HTMLButtonElement>('[aria-expanded]')
      ?.focus()
  }
  return (
    <div className="space-y-6 font-sans">
      <section aria-label="Reporting controls" className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="min-w-0 flex-1 md:hidden">
            <span className="sr-only">Selected reporting period</span>
            <select
              className={`${control} w-full`}
              disabled={Boolean(exporting)}
              value={
                draft.preset === 'custom' && singleDay
                  ? 'specific-day'
                  : draft.preset
              }
              onChange={(event) => {
                const value = event.target.value
                if (value === 'specific-day') {
                  setSingleDay(true)
                  const date = report?.recruitment.period.throughDate || today
                  choose({ preset: 'custom', from: date, to: date })
                } else if (value === 'custom') {
                  setSingleDay(false)
                  choose({
                    preset: 'custom',
                    from: report?.recruitment.period.fromDate,
                    to: report?.recruitment.period.throughDate,
                  })
                } else
                  choose({
                    preset: value as AnalyticsPeriodSelection['preset'],
                    ...(['last7', 'last30', 'last90'].includes(value)
                      ? { includeToday }
                      : {}),
                  })
              }}
            >
              <option value="today">Today</option>
              <option value="last7">Last 7 days</option>
              <option value="last30">Last 30 days</option>
              <option value="last90">Last 90 days</option>
              <option value="this-reporting-week">This reporting week</option>
              <option value="last-reporting-week">Last reporting week</option>
              <option value="specific-day">Specific day</option>
              <option value="custom">Custom range</option>
            </select>
          </label>
          <div
            className="hidden flex-wrap items-center gap-2 md:flex"
            role="group"
            aria-label="Reporting period"
          >
            {(
              [
                ['today', 'Today'],
                ['last7', 'Last 7 days'],
                ['last30', 'Last 30 days'],
                ['last90', 'Last 90 days'],
              ] as const
            ).map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={draft.preset === value}
                onClick={() =>
                  choose({
                    preset: value,
                    ...(value !== 'today' ? { includeToday } : {}),
                  })
                }
                disabled={Boolean(exporting)}
                className={`${action} !px-2 ${draft.preset === value ? '!border-[#184aa2] !bg-[#184aa2] !text-white' : ''}`}
              >
                {label}
              </button>
            ))}
            <label>
              <span className="sr-only">Reporting week</span>
              <select
                className={`${control} w-40`}
                disabled={Boolean(exporting)}
                value={
                  draft.preset?.includes('reporting-week') ? draft.preset : ''
                }
                onChange={(event) => {
                  if (event.target.value)
                    choose({
                      preset: event.target
                        .value as AnalyticsPeriodSelection['preset'],
                    })
                }}
              >
                <option value="" disabled>
                  Reporting week
                </option>
                <option value="this-reporting-week">
                  This reporting week · Fri–Thu
                </option>
                <option value="last-reporting-week">
                  Last reporting week · Fri–Thu
                </option>
              </select>
            </label>
            <button
              type="button"
              className={`${action} !px-2`}
              disabled={Boolean(exporting)}
              aria-pressed={singleDay}
              onClick={() => {
                setSingleDay(true)
                const date = report?.recruitment.period.throughDate || today
                choose({ preset: 'custom', from: date, to: date })
              }}
            >
              Specific day
            </button>
            <button
              type="button"
              className={`${action} !px-2`}
              disabled={Boolean(exporting)}
              aria-pressed={draft.preset === 'custom' && !singleDay}
              onClick={() => {
                setSingleDay(false)
                choose({
                  preset: 'custom',
                  from: report?.recruitment.period.fromDate,
                  to: report?.recruitment.period.throughDate,
                })
              }}
            >
              Custom range
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              className={action}
              aria-label="Refresh application analytics"
              disabled={analytics.isFetching || Boolean(exporting)}
              onClick={() => void analytics.refetch()}
            >
              <PiArrowsClockwise
                aria-hidden="true"
                className={analytics.isFetching ? 'animate-spin' : ''}
              />
            </button>
            <div className="relative" ref={exportRef}>
              <button
                type="button"
                className={`inline-flex items-center gap-2 ${action}`}
                disabled={unavailable}
                aria-expanded={exportOpen}
                aria-controls="analytics-export-options"
                onClick={() => setExportOpen(!exportOpen)}
                onKeyDown={closeExportOnEscape}
              >
                <PiDownloadSimple aria-hidden="true" />
                {exporting ? 'Preparing export…' : 'Export'}
                <PiCaretDown aria-hidden="true" />
              </button>
              {exportOpen && !unavailable ? (
                <div
                  id="analytics-export-options"
                  className="absolute right-0 z-30 mt-2 w-44 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                  aria-label="Export formats"
                >
                  <button
                    className="block w-full rounded px-3 py-2 text-left text-sm font-semibold text-[#184aa2] hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-[#184aa2]"
                    onClick={() => void exportReport('pdf')}
                    onKeyDown={closeExportOnEscape}
                  >
                    Download PDF
                  </button>
                  <button
                    className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-[#184aa2]"
                    onClick={() => void exportReport('csv')}
                    onKeyDown={closeExportOnEscape}
                  >
                    Export CSV
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
        {rollingPeriod ? (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                className="size-4 accent-[#184aa2]"
                checked={includeToday}
                disabled={Boolean(exporting)}
                onChange={(event) => {
                  setIncludeToday(event.target.checked)
                  choose({
                    preset: draft.preset,
                    includeToday: event.target.checked,
                  })
                }}
              />
              Include today
            </label>
            <p className="text-xs text-slate-500">
              {includeToday
                ? 'Calendar days including today so far, not the last 24-hour blocks.'
                : 'Completed calendar days only, ending yesterday.'}
            </p>
          </div>
        ) : draft.preset === 'today' ? (
          <p className="mt-4 text-xs text-slate-500">
            Today from midnight through the last update.
          </p>
        ) : null}
        <form onSubmit={apply} className="mt-3 flex flex-wrap items-end gap-3">
          {draft.preset === 'custom' && singleDay ? (
            <div className="flex items-end gap-2">
              <button
                type="button"
                className={action}
                aria-label="Previous day"
                disabled={
                  !validRange(draft.from, draft.from, today) ||
                  Boolean(exporting)
                }
                onClick={() => {
                  const date = shiftDay(draft.from!, -1)
                  choose({ preset: 'custom', from: date, to: date }, true)
                }}
              >
                <PiCaretLeft aria-hidden="true" />
              </button>
              <label className="grid gap-1 text-xs font-medium text-slate-600">
                Selected day
                <input
                  type="date"
                  required
                  max={today || undefined}
                  className={control}
                  disabled={Boolean(exporting)}
                  value={draft.from || ''}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      from: event.target.value,
                      to: event.target.value,
                    })
                  }
                />
              </label>
              <button
                type="button"
                className={action}
                aria-label="Next day"
                disabled={
                  !validRange(draft.from, draft.from, today) ||
                  draft.from! >= today ||
                  Boolean(exporting)
                }
                onClick={() => {
                  const date = shiftDay(draft.from!, 1)
                  choose({ preset: 'custom', from: date, to: date }, true)
                }}
              >
                <PiCaretRight aria-hidden="true" />
              </button>
            </div>
          ) : null}
          {draft.preset === 'custom' && !singleDay ? (
            <>
              <label className="grid gap-1 text-xs font-medium text-slate-600">
                From
                <input
                  type="date"
                  required
                  max={today || undefined}
                  disabled={Boolean(exporting)}
                  className={control}
                  value={draft.from || ''}
                  onChange={(event) =>
                    setDraft({ ...draft, from: event.target.value })
                  }
                />
              </label>
              <label className="grid gap-1 text-xs font-medium text-slate-600">
                Through
                <input
                  type="date"
                  required
                  max={today || undefined}
                  disabled={Boolean(exporting)}
                  className={control}
                  value={draft.to || ''}
                  onChange={(event) =>
                    setDraft({ ...draft, to: event.target.value })
                  }
                />
              </label>
            </>
          ) : null}
          <label className="grid gap-1 text-xs font-medium text-slate-600">
            Compare with
            <select
              className={control}
              disabled={Boolean(exporting)}
              value={draft.comparison || 'previous'}
              onChange={(event) => {
                const {
                  compareFrom: _from,
                  compareTo: _to,
                  comparison: _mode,
                  ...selected
                } = draft
                void _from
                void _to
                void _mode
                setDraft(
                  event.target.value === 'custom'
                    ? {
                        ...selected,
                        comparison: 'custom',
                        compareFrom:
                          report?.recruitment.period.previousFromDate,
                        compareTo:
                          report?.recruitment.period.previousThroughDate,
                      }
                    : selected,
                )
                setValidation('')
              }}
            >
              <option value="previous">Previous period</option>
              <option value="custom">Custom period</option>
            </select>
          </label>
          {draft.comparison === 'custom' ? (
            <>
              <label className="grid gap-1 text-xs font-medium text-slate-600">
                Comparison from
                <input
                  type="date"
                  required
                  max={today || undefined}
                  className={control}
                  disabled={Boolean(exporting)}
                  value={draft.compareFrom || ''}
                  onChange={(event) =>
                    setDraft({ ...draft, compareFrom: event.target.value })
                  }
                />
              </label>
              <label className="grid gap-1 text-xs font-medium text-slate-600">
                Comparison through
                <input
                  type="date"
                  required
                  max={today || undefined}
                  className={control}
                  disabled={Boolean(exporting)}
                  value={draft.compareTo || ''}
                  onChange={(event) =>
                    setDraft({ ...draft, compareTo: event.target.value })
                  }
                />
              </label>
            </>
          ) : null}
          {draft.preset === 'custom' ||
          draft.comparison === 'custom' ||
          dirty ? (
            <button
              type="submit"
              className={action}
              disabled={analytics.isFetching || Boolean(exporting)}
            >
              Apply period
            </button>
          ) : null}
        </form>
        {report ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-3">
              <PiCalendarBlank
                aria-hidden="true"
                className="size-6 shrink-0 text-[#003B6D]"
              />
              <div>
                <p className="font-semibold text-slate-950">
                  Selected period:{' '}
                  {calendarDate(report.recruitment.period.fromDate)}
                  {report.recruitment.period.fromDate !==
                  report.recruitment.period.throughDate
                    ? ` – ${calendarDate(report.recruitment.period.throughDate)}`
                    : ''}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {report.recruitment.period.dayCount} calendar{' '}
                  {report.recruitment.period.dayCount === 1 ? 'day' : 'days'} ·{' '}
                  {report.recruitment.period.incomplete
                    ? 'Includes today so far'
                    : 'Completed days only'}{' '}
                  · {report.timeZone}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Comparison period:{' '}
                  {calendarDate(report.recruitment.period.previousFromDate)} –{' '}
                  {calendarDate(report.recruitment.period.previousThroughDate)}
                  {' · '}
                  {report.recruitment.period.previousDayCount ||
                    report.recruitment.period.dayCount}{' '}
                  calendar{' '}
                  {(report.recruitment.period.previousDayCount ||
                    report.recruitment.period.dayCount) === 1
                    ? 'day'
                    : 'days'}{' '}
                  ·{' '}
                  {report.recruitment.period.previousIncomplete
                    ? 'Includes today so far'
                    : 'Completed days only'}
                </p>
              </div>
              <InfoTip label="Reporting dates">
                Dates follow {report.timeZone}. Reporting weeks run
                Friday–Thursday. Include today switches Last 7, 30 and 90 days
                between calendar periods through now and completed days ending
                yesterday. Today starts at midnight, not 24 hours ago. Previous
                period uses the preceding equal number of calendar days. Custom
                period uses your comparison dates. Charts align by elapsed day
                or calendar week; daily averages divide totals by calendar days,
                not elapsed hours. Comparisons show activity changes, not
                advertisement attribution.
              </InfoTip>
            </div>
            <p className="text-xs text-slate-500">
              Updated{' '}
              {formatDateInTimeZone(report.generatedAt, report.timeZone, {
                timeStyle: 'short',
              })}
            </p>
          </div>
        ) : null}
        {report &&
        (report.recruitment.period.incomplete ||
          report.recruitment.period.previousIncomplete) ? (
          <p className="mt-2 text-xs font-medium text-amber-800">
            Today is still in progress in the{' '}
            {report.recruitment.period.incomplete &&
            report.recruitment.period.previousIncomplete
              ? 'selected and comparison periods'
              : report.recruitment.period.incomplete
                ? 'selected period'
                : 'comparison period'}
            . Daily averages include today as one calendar day.
          </p>
        ) : null}
        {unequal ? (
          <p className="mt-2 text-xs text-slate-600">
            These periods have different lengths. Total changes are not adjusted
            for duration; compare the daily averages for applications and
            registrations.
          </p>
        ) : null}
        {report?.recruitment.period.overlapping ? (
          <p className="mt-2 text-xs text-amber-800">
            These periods overlap. Activity on shared dates is included
            independently in both periods.
          </p>
        ) : null}
        {dirty ? (
          <p role="status" className="mt-2 text-sm text-amber-800">
            Apply your chosen period to update the report and enable exports.
          </p>
        ) : null}
        {validation || exportError ? (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {validation || exportError}
          </p>
        ) : null}
        {exporting ? (
          <p role="status" className="sr-only">
            Preparing your {exporting.toUpperCase()} report.
          </p>
        ) : null}
      </section>
      {analytics.isLoading ? (
        <div
          role="status"
          aria-label="Loading application analytics"
          className="space-y-4"
        >
          <div className="h-28 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-56 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ) : analytics.isError || !report ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <p className="font-semibold">
            Application analytics could not be loaded.
          </p>
          <p className="mt-2 text-sm">
            {analytics.error?.message ||
              'Try again to load this reporting period.'}
          </p>
          <button
            className={`${action} mt-3`}
            onClick={() => void analytics.refetch()}
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section
            aria-labelledby="application-activity-heading"
            aria-busy={analytics.isFetching}
          >
            <SectionHeading
              id="application-activity-heading"
              title="Application activity"
              icon={PiChartBar}
            />
            <dl className="mb-3 grid gap-3 md:grid-cols-3">
              <Metric
                label="New applications"
                icon={PiFileText}
                value={report.recruitment.applications.comparison}
                dailyAverage={
                  unequal
                    ? report.recruitment.applications.dailyAverage
                    : undefined
                }
                info="Applications submitted during the selected period. Growth compares totals with the comparison period; per day divides each total by its own calendar-day count."
              />
              <Metric
                label="Unique applicants"
                icon={PiUsers}
                value={report.recruitment.applications.applicantComparison}
                info="Each candidate counts once per period, even if they submitted several applications."
              />
              <Metric
                label="New registrations"
                icon={PiUserPlus}
                value={report.recruitment.registrations}
                dailyAverage={
                  unequal
                    ? report.recruitment.registrations.dailyAverage
                    : undefined
                }
                info="Candidate accounts created during this period that still exist. Deleted accounts cannot be reconstructed."
              />
            </dl>
            <div className="grid gap-3 lg:grid-cols-2">
              <ActivityTrend
                title="Applications over time"
                id="applications"
                daily={report.recruitment.applications.daily}
                previousDaily={report.recruitment.applications.previousDaily}
                current={report.recruitment.applications.current}
                previous={report.recruitment.applications.previous}
              />
              <ActivityTrend
                title="Registrations over time"
                id="registrations"
                daily={report.recruitment.registrations.daily}
                previousDaily={report.recruitment.registrations.previousDaily}
                current={report.recruitment.registrations.current}
                previous={report.recruitment.registrations.previous}
                colour="#bd2435"
              />
            </div>
          </section>
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-6">
              <ApplicationReviews report={report} />
              <VacancyPerformance
                key={JSON.stringify(fixedSelection)}
                selection={fixedSelection!}
                unequal={unequal}
                revision={report.generatedAt}
              />
            </div>
            <div className="min-w-0 space-y-4">
              <NeedsAttention report={report} />
              <PlatformOverview report={report} />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
