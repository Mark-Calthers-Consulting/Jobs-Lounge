'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PiGridFour, PiList } from 'react-icons/pi'
import { companyJob, companyJobs, companyJobLifecycle, type CompanyJob, type CompanyJobAction } from '@/api/companyJobs'
import { useUser } from '@/hooks/useUsers'
import { companyApplicationCounts } from '@/api/companyApplications'
import Modal from '@/components/Modal'
import JobDetailContent from '@/components/JobDetailContent'
import styles from './Company.module.css'

export default function CompanyJobDirectory({ organizationId, oversight = false, overview = false, publishingEnabled = false }: {
  organizationId: string; oversight?: boolean; overview?: boolean; publishingEnabled?: boolean
}) {
  const user = useUser().data
  const cache = useQueryClient()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')
  const [view, setView] = useState(overview ? 'draft' : 'all')
  const [page, setPage] = useState(1)
  const [grid, setGrid] = useState(false)
  const [previewId, setPreviewId] = useState('')
  const [decision, setDecision] = useState<{ job: CompanyJob; action: CompanyJobAction; mutationId: string } | null>(null)
  const prefix = ['company-jobs', user?._id, organizationId, oversight]
  const applicants = useQuery({ queryKey: ['company-overview-applications', user?._id, organizationId],
    queryFn: () => companyApplicationCounts(organizationId), enabled: Boolean(user && overview && !oversight), refetchInterval: 30000 })
  const list = useQuery({ queryKey: [...prefix, view, search, sort, page, overview],
    queryFn: () => companyJobs(organizationId, { page, limit: overview ? 5 : 10, search, sort, view }, oversight),
    refetchInterval: 30000 })
  const preview = useQuery({ queryKey: [...prefix, 'preview', previewId],
    queryFn: () => companyJob(organizationId, previewId, oversight), enabled: Boolean(previewId), refetchInterval: 30000 })
  const lifecycle = useMutation({ mutationFn: () => {
    if (!decision) throw new Error('Choose a vacancy')
    return companyJobLifecycle(organizationId, decision.job._id, decision.action,
      { revision: decision.job.revision, mutationId: decision.mutationId })
  }, onSuccess: () => { setDecision(null); void cache.invalidateQueries({ queryKey: ['company-jobs', user?._id, organizationId] }) } })
  const base = `/company/${organizationId}/jobs`
  const announce = useRef<HTMLParagraphElement>(null)
  return <section aria-label={oversight ? 'Company vacancies — read only' : overview ? 'Recent drafts' : 'Company vacancies'}>
    {oversight ? <p className={styles.notice}>Read only · {list.data?.organization.name || 'Company vacancies'}. Recruitment changes are not available from MCC oversight.</p> : null}
    {!oversight && overview && list.data ? <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <div className={styles.panel}><span>Draft vacancies</span><p className="mt-2 text-3xl font-bold">{list.data.counts.drafts}</p></div>
      <div className={styles.panel}><span>Open vacancies</span><p className="mt-2 text-3xl font-bold">{list.data.counts.open ?? 0}</p></div>
      <div className={styles.panel}><span>Closed vacancies</span><p className="mt-2 text-3xl font-bold">{list.data.counts.closed ?? 0}</p></div>
      <div className={styles.panel}><span>Archived vacancies</span><p className="mt-2 text-3xl font-bold">{list.data.counts.archived}</p></div>
    </div> : null}
    {!oversight && overview ? <p className="mb-6 text-sm text-slate-600">{applicants.data ? <Link className="font-semibold text-[#003b6d] underline" href={`/company/${organizationId}/applications`}>{applicants.data.total} applications · {applicants.data.byStatus.pending ?? 0} awaiting review</Link>
      : applicants.isError ? <button type="button" className="underline" onClick={() => void applicants.refetch()}>Retry application totals</button> : 'Loading application totals…'}</p> : null}
    <div className={`mb-4 flex flex-wrap items-center gap-4 ${overview ? 'justify-between' : 'justify-end'}`}>
      {overview ? <h2 className={styles.heading}>Recent drafts</h2> : null}
      {!oversight ? <Link className={styles.button} href={`${base}/create`}>Create job</Link> : null}
    </div>
    {!overview ? <div className="mb-4 flex flex-wrap items-end gap-3">
      <label className="flex min-w-0 flex-1 flex-col gap-2 text-sm">Search vacancies
        <input className={styles.input} value={search} maxLength={100} onChange={(event) => { setSearch(event.target.value); setPage(1) }} type="search" />
      </label>
      <label className="flex flex-col gap-2 text-sm">Show
        <select className={styles.input} value={view} onChange={(event) => { setView(event.target.value); setPage(1) }}>
          <option value="all">All unarchived</option>
          <option value="open">Open{list.data ? ` (${list.data.counts.open ?? 0})` : ''}</option>
          <option value="closed">Closed{list.data ? ` (${list.data.counts.closed ?? 0})` : ''}</option>
          <option value="draft">Drafts{list.data ? ` (${list.data.counts.drafts})` : ''}</option><option value="archived">Archived{list.data ? ` (${list.data.counts.archived})` : ''}</option>
        </select>
      </label>
      <label className="flex flex-col gap-2 text-sm">Sort
        <select className={styles.input} value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}>
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </select>
      </label>
      <div role="group" aria-label="Vacancy layout" className="flex gap-2">
        <button type="button" aria-pressed={!grid} className={`${styles.secondary} ${!grid ? 'ring-2 ring-[#184aa2]' : ''}`} onClick={() => setGrid(false)}><PiList aria-hidden="true" /> List</button>
        <button type="button" aria-pressed={grid} className={`${styles.secondary} ${grid ? 'ring-2 ring-[#184aa2]' : ''}`} onClick={() => setGrid(true)}><PiGridFour aria-hidden="true" /> Grid</button>
      </div>
    </div> : null}
    {list.isPending ? <div role="status" className="space-y-4"><span className="sr-only">Loading vacancies</span>{[1, 2, 3].map((key) => <div key={key} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}</div>
      : list.isError ? <p role="alert" className={`${styles.notice} ${styles.error}`}>{list.error.message} <button type="button" className="underline" onClick={() => void list.refetch()}>Try again</button></p>
      : <>
        <p ref={announce} role="status" className="mb-3 text-sm text-slate-600">{list.data.total} {list.data.total === 1 ? 'vacancy' : 'vacancies'}</p>
        {!list.data.jobs.length ? <div className={styles.panel}><h3 className={styles.heading}>{search ? 'No matching vacancies' : 'No vacancies in this view'}</h3><p className={styles.subtitle}>{search ? 'Try another title or clear the search.' : 'New vacancies start as private drafts. Use the Show filter to see other statuses.'}</p></div>
          : <div className={grid && !overview ? 'grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>{list.data.jobs.map((job) =>
            <article key={job._id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="text-lg font-semibold wrap-break-word">{job.title}</h3><span className="rounded bg-slate-100 px-2 py-1 text-xs">{job.deletedAt ? 'Archived' : job.status}</span></div>
              <p className="text-sm text-slate-600 wrap-break-word">{job.location} · {job.jobType} · {job.level}</p>
              <div className="mt-auto flex flex-wrap gap-3 text-sm">
                <button type="button" className="font-semibold text-[#003b6d] underline" onClick={() => setPreviewId(job._id)}>Preview<span className="sr-only"> {job.title}</span></button>
                {!oversight && !job.deletedAt ? <Link className="font-semibold text-[#003b6d] underline" href={`${base}/${job._id}/edit`}>Edit<span className="sr-only"> {job.title}</span></Link> : null}
                {!oversight && !job.deletedAt ? <button type="button" disabled={job.status !== 'Open' && !publishingEnabled}
                  className="font-semibold text-[#003b6d] underline disabled:opacity-50 disabled:no-underline"
                  onClick={() => { lifecycle.reset(); setDecision({ job, action: job.status === 'Open' ? 'close' : job.status === 'Closed' ? 'reopen' : 'publish', mutationId: crypto.randomUUID() }) }}>
                  {job.status === 'Open' ? 'Close' : job.status === 'Closed' ? 'Reopen' : 'Publish'}<span className="sr-only"> {job.title}</span></button> : null}
                {oversight ? <Link className="font-semibold text-[#003b6d] underline" href={`/admin-center/organizations/${organizationId}/applications?jobId=${encodeURIComponent(job._id)}`}>View applicants</Link> : null}
                {!oversight ? <Link className="font-semibold text-[#003b6d] underline" href={`/company/${organizationId}/applications?jobId=${encodeURIComponent(job._id)}`}>Applicants<span className="sr-only"> for {job.title}</span></Link> : null}
                {!oversight ? <button type="button" className="font-semibold text-[#003b6d] underline" onClick={() => { lifecycle.reset(); setDecision({ job, action: job.deletedAt ? 'restore' : 'archive', mutationId: crypto.randomUUID() }) }}>{job.deletedAt ? 'Restore' : 'Archive'}<span className="sr-only"> {job.title}</span></button> : null}
              </div>
            </article>)}</div>}
        {!overview ? <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
          <button type="button" className={styles.secondary} disabled={page <= 1 || list.isFetching} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span>Page {page} of {list.data.totalPages}</span>
          <button type="button" className={styles.secondary} disabled={page >= list.data.totalPages || list.isFetching} onClick={() => setPage((value) => value + 1)}>Next</button>
        </div> : <Link className="mt-4 inline-block font-semibold text-[#003b6d] underline" href={base}>View all drafts</Link>}
      </>}
    <Modal isOpen={Boolean(previewId)} onClose={() => setPreviewId('')} onSubmit={() => setPreviewId('')} actionLabel="Close preview" title="Private vacancy preview"
      body={preview.isPending ? <p role="status">Loading preview…</p> : preview.isError ? <p role="alert">{preview.error.message}</p> : preview.data ? <JobDetailContent job={preview.data} backHref={oversight ? '/admin-center/organizations' : base} sidebarContent={<p>{preview.data.deletedAt ? 'Archived' : preview.data.status}{!oversight && preview.data.status === 'Open' && !publishingEnabled ? ' · Public recruitment is paused' : ''}</p>} /> : undefined} />
    <Modal isOpen={Boolean(decision)} onClose={() => setDecision(null)} title={`${decision ? decision.action[0].toUpperCase() + decision.action.slice(1) : 'Update'} vacancy?`}
      actionLabel={lifecycle.isPending ? 'Saving…' : 'Confirm change'} disabled={lifecycle.isPending}
      onSubmit={() => lifecycle.mutate()} body={<><p>{decision?.job.title}. {decision?.action === 'restore' ? 'It will return to Draft and remain private.' : decision?.action === 'archive' ? 'It will be hidden and stop accepting applications. Application history is kept. Restoring returns it to Draft.' : decision?.action === 'close' ? 'It will stop accepting applications and leave public listings. Application history is kept.' : 'It will become public and accept applications while the company and public recruitment are active.'}</p>{lifecycle.isError ? <p role="alert" className="mt-3">{lifecycle.error.message}</p> : null}</>} />
  </section>
}
