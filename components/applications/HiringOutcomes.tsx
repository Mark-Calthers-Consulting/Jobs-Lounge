import Link from 'next/link'
import { PiTrophy } from 'react-icons/pi'
import type { HiringAnalytics, HiringSnapshot } from '@/types/types'
import { Change, InfoTip } from './analytics/AnalyticsUi'

export default function HiringOutcomes({ snapshot, period }: { snapshot?: HiringSnapshot; period?: HiringAnalytics }) {
  if (!snapshot && !period) return null
  const metrics = period ? [
    { label: 'Hired applications', value: period.hires.current, comparison: period.hires,
      info: 'Applications currently marked Hired whose actual hire date is in this period. Includes applications received earlier. Corrections remove applications no longer marked Hired.' },
    { label: 'People hired', value: period.people.current, comparison: period.people,
      info: 'Distinct candidates hired in this period. A candidate with multiple hired applications is counted once.' },
    { label: 'Vacancies with hires', value: period.vacancies.current, comparison: period.vacancies,
      info: 'Distinct vacancy records with at least one application hired in this period. This does not assert that every opening on the vacancy has been filled.' },
  ] : snapshot ? [
    { label: 'Hired applications', value: snapshot.hires, info: 'Current retained applications explicitly marked Hired. Repeat saves and multiple stage changes do not create additional hires.' },
    { label: 'People hired', value: snapshot.people, info: 'Distinct candidates with at least one application currently marked Hired.' },
    { label: 'Vacancies with hires', value: snapshot.vacancies, info: 'Distinct vacancy records with at least one current hired application, not the number of available positions filled.' },
    { label: 'Application hire rate', value: snapshot.applicationHireRate === null ? '—' : `${snapshot.applicationHireRate}%`,
      info: 'Applications currently marked Hired divided by all retained applications. This is a current snapshot, not a success rate for the selected reporting period or a unique candidate conversion rate.' },
  ] : []
  return <section aria-label={period ? 'Hiring outcomes for selected period' : 'Hiring outcomes'} className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="flex items-center gap-2 text-lg font-semibold text-slate-950"><PiTrophy aria-hidden="true" className="size-5 text-cyan-800" />Hiring outcomes</h2>
        <p className="mt-1 text-sm text-slate-600 text-pretty">{period ? 'By actual hire date in the selected and comparison periods.' : 'Current recorded outcomes across all applications.'}</p></div>
      <Link href="/admin-center/applications/inbox?status=hired" className="rounded text-sm font-semibold text-[#184aa2] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]">View hired applications →</Link>
    </div>
    <dl className={`mt-4 grid gap-4 grid-cols-2 ${period ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
      {metrics.map((metric) => <div key={metric.label} className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <dt className="text-sm text-slate-600">{metric.label}<InfoTip label={metric.label}>{metric.info}</InfoTip></dt>
        <dd className="mt-2 text-2xl font-semibold tabular-nums text-slate-950">{typeof metric.value === 'number' ? metric.value.toLocaleString('en-NG') : metric.value}</dd>
        {'comparison' in metric && metric.comparison ? <div className="mt-2 text-xs"><Change value={metric.comparison} /><p className="mt-1 text-slate-500">{metric.comparison.previous.toLocaleString('en-NG')} in comparison period</p></div> : null}
      </div>)}
    </dl>
    {(period?.hires.current ?? snapshot?.hires) === 0 ? <p className="mt-3 text-sm text-slate-500 text-pretty">No hires recorded{period ? ' for this period' : ' yet'}. Open an application and choose Hired to record a confirmed hire.</p> : null}
  </section>
}
