'use client'

import { useMemo } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PaginationControls from '@/components/PaginationControls'
import { usePlatformSettings } from '@/components/PlatformSettingsProvider'
import { useApplicationExportHistory } from '@/hooks/useApplicationWorkspace'
import type { ApplicationExportHistoryEntry, ApplicationExportHistoryType } from '@/types/types'

const TYPE_LABELS: Record<ApplicationExportHistoryType, string> = {
  comprehensive: 'Application records',
  'vacancy-summary': 'Vacancy summary',
  'recruitment-analytics': 'Recruitment analytics',
}

const APPROVAL_LABELS = {
  'approved-request': 'Approved request',
  'not-required': 'Not required',
  'super-admin-direct': 'Super admin direct',
}

const SCOPE_LABELS: Record<string, string> = {
  all: 'All vacancy statuses',
  open: 'Open vacancies',
  draft: 'Draft vacancies',
  closed: 'Closed vacancies',
  archived: 'Archived vacancies',
  filtered: 'Filtered applications',
  selected: 'Selected applications',
  aggregate: 'Aggregate report',
}

const ROLE_LABELS: Record<string, string> = {
  'super-admin': 'Super administrator',
  recruiter: 'Recruiter',
  admin: 'Administrator',
}

const focusClass = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2'

const ApprovalBadge = ({ entry }: { entry: ApplicationExportHistoryEntry }) => (
  <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium ${
    entry.approval === 'approved-request'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : 'border-slate-200 bg-slate-50 text-slate-700'
  }`}>
    {APPROVAL_LABELS[entry.approval]}
  </span>
)

export default function ApplicationExportHistory() {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const { timeZone } = usePlatformSettings()
  const rawType = searchParams.get('historyType')
  const type = rawType && Object.hasOwn(TYPE_LABELS, rawType)
    ? rawType as ApplicationExportHistoryType
    : undefined
  const rawPage = Number(searchParams.get('historyPage') || 1)
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const history = useApplicationExportHistory({ page, limit: 20, type })
  const formatter = useMemo(() => new Intl.DateTimeFormat('en-NG', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone,
  }), [timeZone])
  const update = (name: 'historyPage' | 'historyType', value?: string) => {
    const next = new URLSearchParams(searchParams.toString())
    if (value) next.set(name, value)
    else next.delete(name)
    if (name !== 'historyPage') next.delete('historyPage')
    router.replace(`${pathname}?${next}`, { scroll: false })
  }
  const format = (value: string) => formatter.format(new Date(value))
  const scope = (entry: ApplicationExportHistoryEntry) => (
    entry.scope ? SCOPE_LABELS[entry.scope] || 'Scope not recorded' : 'Scope not recorded'
  )

  return (
    <section aria-labelledby="export-history-heading" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="export-history-heading" className="text-lg font-semibold text-slate-950">Export history</h2>
          <p className="mt-1 text-sm text-slate-600">
            Successful CSV exports, including approved requests and exports that do not need approval.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-medium text-slate-700">
            <span className="mb-1 block">Export type</span>
            <select
              value={type || ''}
              onChange={(event) => update('historyType', event.target.value || undefined)}
              className={`max-w-full rounded-lg border border-slate-300 bg-white px-3 py-2 ${focusClass}`}
            >
              <option value="">All exports</option>
              {Object.entries(TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button
            type="button"
            onClick={() => void history.refetch()}
            disabled={history.isFetching}
            className={`rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 ${focusClass}`}
          >
            {history.isFetching ? 'Refreshing…' : 'Refresh history'}
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
        <p>Generated means the server returned a CSV, not proof it was saved to a device. CV previews and external document links are not included.</p>
        <p className="mt-2">Original files and exact search or date filters are not stored in this history.</p>
      </div>

      {history.isLoading ? (
        <div role="status" aria-label="Loading export history" className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <span className="sr-only">Loading export history…</span>
          {[0, 1, 2].map((row) => (
            <div key={row} aria-hidden="true" className="grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-3">
              <div className="h-4 rounded bg-slate-200 motion-safe:animate-pulse" />
              <div className="h-4 rounded bg-slate-200 motion-safe:animate-pulse" />
              <div className="h-4 rounded bg-slate-200 motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      ) : history.isError || !history.data ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900">
          <p className="font-semibold">Export history could not be loaded.</p>
          <p className="mt-1 text-sm">Try again. Approval requests are still available in the other view.</p>
          <button type="button" onClick={() => void history.refetch()} className={`mt-4 rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white hover:bg-red-800 ${focusClass}`}>Try again</button>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-600" aria-live="polite">
            {history.data.pagination.total.toLocaleString()} {history.data.pagination.total === 1 ? 'export' : 'exports'}
            {' · '}Times shown in {timeZone}
            {history.data.retentionDays !== null ? ` · Audit history retained for ${history.data.retentionDays.toLocaleString()} days` : ''}
          </p>
          {history.data.data.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <h3 className="font-semibold text-slate-950">{type ? 'No exports of this type' : 'No recorded exports'}</h3>
              <p className="mt-2 text-sm text-slate-500">{type ? 'Choose another export type to see more activity.' : 'Successful CSV exports will appear here. Pending requests stay in Approval requests.'}</p>
              {type ? <button type="button" onClick={() => update('historyType')} className={`mt-4 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 ${focusClass}`}>Show all exports</button> : null}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Successful CSV exports with exporter, approval requirement, scope, row count and generation time.</caption>
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      {['Export', 'Staff member', 'Approval', 'Recorded scope', 'Rows', 'Generated'].map((label) => <th key={label} scope="col" className="px-4 py-3 font-semibold">{label}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history.data.data.map((entry) => (
                      <tr key={entry.id}>
                        <th scope="row" className="px-4 py-4 font-semibold text-slate-950">{TYPE_LABELS[entry.type]}</th>
                        <td className="px-4 py-4 text-slate-800">
                          <span className="block">{entry.staff.name || 'Staff account unavailable'}</span>
                          <span className="mt-1 block text-xs text-slate-500">{ROLE_LABELS[entry.staff.role || ''] || 'Staff'}</span>
                        </td>
                        <td className="px-4 py-4"><ApprovalBadge entry={entry} /></td>
                        <td className="px-4 py-4 text-slate-600">{scope(entry)}</td>
                        <td className="px-4 py-4 font-medium tabular-nums text-slate-800">{entry.recordCount?.toLocaleString() ?? 'Not recorded'}</td>
                        <td className="px-4 py-4 text-slate-600"><time dateTime={entry.generatedAt}>{format(entry.generatedAt)}</time></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-slate-100 md:hidden" aria-label="CSV export history">
                {history.data.data.map((entry) => (
                  <li key={entry.id} className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-slate-950">{TYPE_LABELS[entry.type]}</h3>
                      <ApprovalBadge entry={entry} />
                    </div>
                    <p className="text-sm text-slate-700">{entry.staff.name || 'Staff account unavailable'}<span className="block text-xs text-slate-500">{ROLE_LABELS[entry.staff.role || ''] || 'Staff'}</span></p>
                    <dl className="grid grid-cols-2 gap-3 text-sm">
                      <div><dt className="text-slate-500">Recorded scope</dt><dd className="mt-1 text-slate-800">{scope(entry)}</dd></div>
                      <div><dt className="text-slate-500">Rows</dt><dd className="mt-1 font-medium tabular-nums text-slate-800">{entry.recordCount?.toLocaleString() ?? 'Not recorded'}</dd></div>
                      <div className="col-span-2"><dt className="text-slate-500">Generated</dt><dd className="mt-1 text-slate-800"><time dateTime={entry.generatedAt}>{format(entry.generatedAt)}</time></dd></div>
                    </dl>
                  </li>
                ))}
              </ul>
              <PaginationControls pagination={history.data.pagination} onPageChange={(nextPage) => update('historyPage', String(nextPage))} />
            </div>
          )}
          {history.data.data.length === 0 ? <PaginationControls pagination={history.data.pagination} onPageChange={(nextPage) => update('historyPage', String(nextPage))} /> : null}
        </>
      )}
    </section>
  )
}
