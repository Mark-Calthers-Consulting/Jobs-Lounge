'use client'

import Link from 'next/link'
import { Fragment, useEffect, useState } from 'react'
import { PiBriefcase, PiCaretDown, PiMagnifyingGlass } from 'react-icons/pi'
import { useVacancyAnalytics } from '@/hooks/useApplicationWorkspace'
import type {
  AnalyticsPeriodSelection,
  VacancyAnalyticsFilters,
} from '@/types/types'
import { count, changeLabel, rate } from './reporting'
import { action, control, InfoTip, link, SectionHeading } from './AnalyticsUi'
import { StageBreakdown } from './ApplicationReviews'

export default function VacancyPerformance({
  selection,
  revision,
  unequal = false,
}: {
  selection: AnalyticsPeriodSelection
  revision: string
  unequal?: boolean
}) {
  const [page, setPage] = useState(1)
  const [input, setInput] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] =
    useState<VacancyAnalyticsFilters['sort']>('applications')
  const [expanded, setExpanded] = useState<string | null>(null)
  const query = useVacancyAnalytics(
    selection,
    page,
    { search: search || undefined, sort },
    revision,
  )
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const value = input.trim()
      if ((value.length === 0 || value.length >= 3) && value !== search) {
        setSearch(value)
        setPage(1)
        setExpanded(null)
      }
    }, 350)
    return () => window.clearTimeout(timer)
  }, [input, search])
  return (
    <section
      aria-labelledby="vacancy-performance-heading"
      aria-busy={query.isFetching}
    >
      <SectionHeading
        id="vacancy-performance-heading"
        title="Vacancy performance"
        icon={PiBriefcase}
        info="Received counts use submission dates. Reviewed counts use recorded status changes during the selected period, including older applications. A vacancy appears if it has submissions or recorded review work in either comparison period."
      >
        <Link className={link} href="/admin-center/applications/by-vacancy">
          View vacancies
        </Link>
      </SectionHeading>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <form
          className="flex flex-wrap items-center gap-3 p-3"
          onSubmit={(event) => {
            event.preventDefault()
            const value = input.trim()
            if (!value || value.length >= 3) {
              setSearch(value)
              setPage(1)
              setExpanded(null)
            }
          }}
        >
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search vacancy performance</span>
            <PiMagnifyingGlass
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={input}
              maxLength={80}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search vacancies…"
              className={`${control} w-full pl-9`}
            />
          </label>
          <label>
            <span className="sr-only">Sort vacancy performance</span>
            <select
              value={sort}
              className={control}
              onChange={(event) => {
                setSort(event.target.value as VacancyAnalyticsFilters['sort'])
                setPage(1)
                setExpanded(null)
              }}
            >
              <option value="applications">Most applications</option>
              <option value="reviewed">Most reviewed</option>
              <option value="growth">Biggest increase</option>
              <option value="name">Vacancy name</option>
            </select>
          </label>
        </form>
        {input.trim().length > 0 && input.trim().length < 3 ? (
          <p className="px-3 pb-2 text-xs text-slate-500">
            Use at least 3 characters to search.
          </p>
        ) : null}
        {query.isPending ? (
          <div
            role="status"
            aria-label="Loading vacancy performance"
            className="space-y-2 p-4"
          >
            {Array.from({ length: 5 }, (_, index) => (
              <div
                key={index}
                className="h-12 animate-pulse rounded bg-slate-100"
              />
            ))}
          </div>
        ) : query.isError ? (
          <div role="alert" className="p-4 text-sm text-red-700">
            Vacancy performance could not be loaded.{' '}
            <button className={action} onClick={() => void query.refetch()}>
              Retry vacancy performance
            </button>
          </div>
        ) : query.data ? (
          <>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <caption className="sr-only">
                  Vacancy performance and application status breakdowns
                </caption>
                <thead className="border-y border-slate-100 bg-slate-50 text-xs text-slate-600">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Vacancy
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Received
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Reviewed
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Change
                      <InfoTip label="Vacancy change">
                        Change in applications received compared with the
                        comparison period. Changes use totals, not duration
                        adjusted rates. Biggest increase sorts by the absolute
                        increase, not percentage.
                      </InfoTip>
                    </th>
                    <th scope="col" className="px-3 py-2">
                      <span className="sr-only">Status breakdown</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {query.data.data.map((row) => (
                    <Fragment key={row.jobId}>
                      <tr>
                        <th
                          scope="row"
                          className="max-w-64 px-3 py-3 font-normal"
                        >
                          {row.available ? (
                            <Link
                              href={`/admin-center/applications/jobs/${row.jobId}`}
                              className="font-semibold text-slate-950 hover:text-[#184aa2] hover:underline focus-visible:ring-2 focus-visible:ring-[#184aa2]"
                            >
                              {row.title}
                            </Link>
                          ) : (
                            <span className="font-semibold text-slate-500">
                              {row.title}
                            </span>
                          )}
                          <span className="mt-0.5 block text-xs text-slate-500">
                            {row.company || 'Company unavailable'}
                            {row.archived ? ' · Archived' : ''}
                          </span>
                        </th>
                        <td className="px-3 py-3 tabular-nums">
                          <strong className="font-semibold">
                            {count(row.applications)}
                          </strong>
                          <span className="mt-0.5 block text-xs text-slate-500">
                            {count(row.previous)} comparison
                          </span>
                          {unequal && row.dailyAverage ? (
                            <span className="mt-1 block text-xs text-slate-600">
                              Per day: {rate(row.dailyAverage.current)} selected
                              · {rate(row.dailyAverage.previous)} comparison
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-3 font-semibold tabular-nums">
                          {row.reviews ? count(row.reviews.current) : '—'}
                        </td>
                        <td
                          className={`px-3 py-3 text-xs font-semibold ${row.comparison.change > 0 ? 'text-emerald-700' : row.comparison.change < 0 ? 'text-red-700' : 'text-slate-500'}`}
                        >
                          {changeLabel(row.comparison)}
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            aria-label={`Status breakdown for ${row.title}`}
                            aria-expanded={expanded === row.jobId}
                            aria-controls={`vacancy-status-${row.jobId}`}
                            onClick={() =>
                              setExpanded(
                                expanded === row.jobId ? null : row.jobId,
                              )
                            }
                            className="rounded p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]"
                          >
                            <PiCaretDown
                              aria-hidden="true"
                              className={
                                expanded === row.jobId ? 'rotate-180' : ''
                              }
                            />
                          </button>
                        </td>
                      </tr>
                      {expanded === row.jobId ? (
                        <tr id={`vacancy-status-${row.jobId}`}>
                          <td colSpan={5} className="bg-slate-50 px-4 py-3">
                            <div className="max-w-md">
                              <p className="mb-3 text-xs font-medium text-slate-500">
                                Current status of applications received this
                                period
                              </p>
                              <StageBreakdown
                                stages={row.currentStages}
                                total={row.applications}
                                heading={false}
                              />
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  ))}
                  {!query.data.data.length ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-sm text-slate-500">
                        {search
                          ? 'No vacancies match this search.'
                          : 'No applications or recorded reviews in either period.'}
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3 py-2 text-xs text-slate-500">
              <p>
                {query.data.pagination.total
                  ? `${(page - 1) * 5 + 1}–${Math.min(page * 5, query.data.pagination.total)} of ${count(query.data.pagination.total)} vacancies`
                  : '0 vacancies'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  className={action}
                  aria-label="Previous vacancies"
                  disabled={
                    !query.data.pagination.hasPreviousPage || query.isFetching
                  }
                  onClick={() => {
                    setPage(page - 1)
                    setExpanded(null)
                  }}
                >
                  Previous
                </button>
                <span>Page {page}</span>
                <button
                  className={action}
                  aria-label="Next vacancies"
                  disabled={
                    !query.data.pagination.hasNextPage || query.isFetching
                  }
                  onClick={() => {
                    setPage(page + 1)
                    setExpanded(null)
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  )
}
