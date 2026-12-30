'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { companyApplications, companyApplicationCounts, companyApplicationVacancies, type CompanyApplicationFilters } from '@/api/companyApplications'
import { useUser } from '@/hooks/useUsers'
import { companyReviewKey, companyReviewRetry, useCompanyReviewMutations } from '@/hooks/useCompanyApplications'
import { usePlatformSettings } from '@/components/PlatformSettingsProvider'
import { STAGES, StatusBadge, formatDate } from '@/components/applications/workspaceUi'
import AcademicAssessmentBadge from '@/components/applications/AcademicAssessmentBadge'
import HireDateField, { hireDateToday } from '@/components/applications/HireDateField'
import Modal from '@/components/Modal'
import type { ApplicationStatus } from '@/constants/enums'
import styles from './Company.module.css'

const filterFields = ['search', 'jobId', 'status', 'priority', 'appliedFrom', 'appliedTo', 'education', 'experienceMin', 'experienceMax', 'sort'] as const

export default function CompanyApplications({ organizationId, oversight = false }: { organizationId: string; oversight?: boolean }) {
  const parameters = useSearchParams()
  const filters = Object.fromEntries(filterFields.map((key) => [key, parameters.get(key) || undefined])) as CompanyApplicationFilters
  const path = `${oversight ? '/admin-center/organizations' : '/company'}/${organizationId}/applications`
  const applied = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== undefined).map(([key, value]) => [key, String(value)]))
  const href = `${path}${applied.size ? `?${applied}` : ''}`
  return <section aria-labelledby="company-applicants-heading" className={styles.review}>
    <h1 id="company-applicants-heading" className={styles.title}>Applicants</h1>
    <p className={styles.subtitle}>Review applications to this company’s vacancies.</p>
    <ApplicationFilters key={applied.toString()} organizationId={organizationId} filters={filters} path={path} oversight={oversight} />
    <ApplicationResults key={`${organizationId}:${applied}`} organizationId={organizationId} filters={filters} href={href} oversight={oversight} />
  </section>
}

function ApplicationFilters({ organizationId, filters, path, oversight }: { organizationId: string; filters: CompanyApplicationFilters; path: string; oversight: boolean }) {
  const user = useUser().data
  const router = useRouter()
  const [vacancySearch, setVacancySearch] = useState('')
  const [vacancyPage, setVacancyPage] = useState(1)
  const [jobId, setJobId] = useState(filters.jobId || '')
  const { timeZone } = usePlatformSettings()
  const vacancies = useQuery({ queryKey: [...companyReviewKey(user?._id, organizationId, oversight), 'vacancies', vacancySearch, vacancyPage, jobId],
    queryFn: () => companyApplicationVacancies(organizationId, { search: vacancySearch, page: vacancyPage, selectedJobId: jobId || undefined }, oversight),
    enabled: Boolean(user), retry: companyReviewRetry })
  const options = vacancies.data?.jobs ?? []
  const selected = vacancies.data?.selected
  return <form className={`${styles.reviewPanel} ${styles.reviewFilters}`} aria-label="Applicant filters" onSubmit={(event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = new URLSearchParams()
    filterFields.forEach((key) => {
      const value = key === 'status' ? filters.status : String(form.get(key) || '').trim()
      if (value) values.set(key, value)
    })
    router.push(`${path}${values.size ? `?${values}` : ''}`)
  }}>
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <label className={`${styles.field} col-span-2 sm:col-span-1`}>Search name or email<input name="search" type="search" maxLength={100} defaultValue={filters.search} /></label>
      <label className={`${styles.field} col-span-2 sm:col-span-1`}>Vacancy<select name="jobId" value={jobId} onChange={(event) => setJobId(event.target.value)}>
        <option value="">All company vacancies</option>
        {selected && !options.some((job) => job._id === selected._id) ? <option value={selected._id}>{selected.title} · {selected.location}</option> : null}
        {options.map((job) => <option value={job._id} key={job._id}>{job.title} · {job.location}{job.deletedAt ? ' (archived)' : ''}</option>)}
      </select></label>
      <label className={styles.field}>Priority<select name="priority" defaultValue={filters.priority || ''}>
        <option value="">Any priority</option><option value="true">Priority only</option><option value="false">Not priority</option>
      </select></label>
      <label className={styles.field}>Sort<select name="sort" defaultValue={filters.sort || 'newest'}>
        <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">Name</option>
        <option value="priority">Priority first</option><option value="updated">Recently updated</option>
        <option value="experience-desc">Most experience</option><option value="experience-asc">Least experience</option>
      </select></label>
    </div>
    <details className="mt-4 text-sm">
      <summary className="w-fit cursor-pointer rounded font-semibold text-[#003b6d]">More filters and vacancy search</summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className={styles.field}>Applied from<input name="appliedFrom" type="date" defaultValue={filters.appliedFrom} /></label>
        <label className={styles.field}>Applied through<input name="appliedTo" type="date" defaultValue={filters.appliedTo} /></label>
        <label className={styles.field}>Minimum years of experience<input name="experienceMin" type="number" min={0} max={60} defaultValue={filters.experienceMin} /></label>
        <label className={styles.field}>Maximum years of experience<input name="experienceMax" type="number" min={0} max={60} defaultValue={filters.experienceMax} /></label>
        <label className={styles.field}>Qualification<input name="education" maxLength={120} defaultValue={filters.education} placeholder="Any qualification" /></label>
      </div>
      <p className="mt-2 text-slate-600">Dates include the whole day in {timeZone}.</p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className={styles.field}>Find a vacancy<input type="search" maxLength={100} value={vacancySearch} onChange={(event) => { setVacancySearch(event.target.value); setVacancyPage(1) }} /></label>
        <button type="button" className={styles.secondary} disabled={vacancyPage === 1 || vacancies.isFetching} onClick={() => setVacancyPage((page) => page - 1)}>Previous vacancies</button>
        <button type="button" className={styles.secondary} disabled={!vacancies.data?.hasNextPage || vacancies.isFetching} onClick={() => setVacancyPage((page) => page + 1)}>More vacancies</button>
      </div>
    </details>
    {vacancies.isError ? <p role="alert" className={`${styles.notice} ${styles.error}`}>Vacancies could not be loaded. <button type="button" className="underline" onClick={() => void vacancies.refetch()}>Retry vacancy search</button></p> : null}
    <div className={styles.actions}><button type="submit" className={styles.button}>Apply filters</button><Link className={styles.secondary} href={path}>Clear filters</Link></div>
  </form>
}

function ApplicationResults({ organizationId, filters, href, oversight }: { organizationId: string; filters: CompanyApplicationFilters; href: string; oversight: boolean }) {
  const user = useUser().data
  const { timeZone } = usePlatformSettings()
  const router = useRouter()
  const [cursors, setCursors] = useState<Array<string | undefined>>([undefined])
  const [selected, setSelected] = useState<string[]>([])
  const [decision, setDecision] = useState<{ status: ApplicationStatus; applications: { applicationId: string; workflowVersion: number }[] }>()
  const closeDecision = useCallback(() => setDecision(undefined), [])
  const [hiredOn, setHiredOn] = useState('')
  const [message, setMessage] = useState('')
  const { bulk, refresh } = useCompanyReviewMutations(organizationId)
  const key = companyReviewKey(user?._id, organizationId, oversight)
  const list = useQuery({ queryKey: [...key, 'list', filters, cursors.at(-1)],
    queryFn: () => companyApplications(organizationId, { ...filters, limit: 20, cursor: cursors.at(-1) }, oversight),
    enabled: Boolean(user), retry: companyReviewRetry, refetchInterval: 30000 })
  const counts = useQuery({ queryKey: [...key, 'counts', filters], queryFn: () => companyApplicationCounts(organizationId, filters, oversight),
    enabled: Boolean(user), retry: companyReviewRetry, refetchInterval: 30000 })
  const changeStage = (status?: ApplicationStatus) => {
    const params = new URLSearchParams(href.split('?')[1])
    if (status) params.set('status', status); else params.delete('status')
    router.push(`${href.split('?')[0]}${params.size ? `?${params}` : ''}`)
  }
  const rows = list.data?.data ?? []
  const visibleSelected = rows.filter((row) => selected.includes(row.applicationId))
  return <div className="mt-4 space-y-4">
    <div role="group" aria-label="Application stages" className={`${styles.stageFilters} flex flex-wrap gap-2`}>
      <button type="button" className={!filters.status ? styles.button : styles.secondary} aria-pressed={!filters.status} onClick={() => changeStage()}>All{counts.data ? ` (${counts.data.total})` : ''}</button>
      {STAGES.map((stage) => <button key={stage.value} type="button" aria-pressed={filters.status === stage.value}
        className={filters.status === stage.value ? styles.button : styles.secondary} onClick={() => changeStage(stage.value)}>{stage.label}{counts.data ? ` (${counts.data.byStatus[stage.value] ?? 0})` : ''}</button>)}
    </div>
    {counts.isError && !list.isError ? <p role="alert" className={styles.error}>Stage totals could not be loaded. <button type="button" className="underline" onClick={() => void counts.refetch()}>Retry stage totals</button></p> : null}
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        {!oversight && !list.isPending && !list.isError && rows.length ? <label className="flex items-center gap-2"><input type="checkbox" checked={visibleSelected.length === rows.length} onChange={(event) => setSelected(event.target.checked ? rows.map((row) => row.applicationId) : [])} />Select this page</label> : null}
        <p role="status">{visibleSelected.length ? `${visibleSelected.length} selected on this page` : 'Applications to this company only'}</p>
        {!oversight && !list.isError && visibleSelected.length ? <label className="flex items-center gap-2">Move selected to<select aria-label="Move selected applications to" className={styles.input} value="" disabled={bulk.isPending} onChange={(event) => {
          if (!event.target.value) return
          bulk.reset(); setHiredOn(hireDateToday(timeZone))
          setDecision({ status: event.target.value as ApplicationStatus, applications: visibleSelected.map((row) => ({ applicationId: row.applicationId, workflowVersion: row.workflowVersion })) })
        }}><option value="">Choose stage</option>{STAGES.map((stage) => <option key={stage.value} value={stage.value}>{stage.label}</option>)}</select></label> : null}
      </div>
      <button type="button" className={styles.secondary} disabled={list.isFetching} onClick={() => { if (oversight) { void list.refetch(); void counts.refetch() } else void refresh() }}>Refresh applications</button>
    </div>
    {list.isPending ? <div role="status" className="space-y-3"><span className="sr-only">Loading applications</span>{[1, 2, 3].map((n) => <div key={n} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}</div>
      : list.isError ? <p role="alert" className={`${styles.notice} ${styles.error}`}>{list.error.message} <button type="button" className="underline" onClick={() => void list.refetch()}>Try again</button></p>
      : !rows.length ? <div className={styles.panel}><h2 className={styles.heading}>No applications{Object.values(filters).some(Boolean) ? ' match these filters' : ' yet'}</h2><p className={styles.subtitle}>{Object.values(filters).some(Boolean) ? 'Clear or adjust your filters to see more applications. ' : ''}Applications appear here when candidates apply to published vacancies.</p></div>
      : <div className="grid gap-3">{rows.map((row) => <article key={row.applicationId} className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
          {!oversight ? <input type="checkbox" className="mt-1 size-4 shrink-0" aria-label={`Select ${row.name || 'unnamed candidate'}`} checked={selected.includes(row.applicationId)} onChange={(event) => setSelected((ids) => event.target.checked ? [...ids, row.applicationId] : ids.filter((id) => id !== row.applicationId))} /> : null}
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><h2 className="text-lg font-semibold wrap-break-word"><Link className="text-[#003b6d] hover:underline" href={`${href.split("?")[0]}/${row.applicationId}?returnTo=${encodeURIComponent(href)}`}>{row.name || 'Unnamed candidate'}</Link></h2>
              <p className="mt-1 text-sm text-slate-600 wrap-break-word">{row.title} · {row.location}</p></div>
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={row.status} />{row.priority ? <span className="text-sm font-semibold text-amber-800">Priority</span> : null}<AcademicAssessmentBadge result={row.academicAssessment?.result} /></div>
          </div><div className="mt-3 flex flex-wrap justify-between gap-3 text-sm text-slate-600">
            <p className="wrap-break-word">{row.highestEducation || 'Education not provided'} · {row.postNyscExperience === undefined ? 'Experience not provided' : `${row.postNyscExperience} years’ experience`}</p>
            <p>Applied {formatDate(row.createdAt, list.data?.timeZone || timeZone)}</p>
          </div></div>
        </article>)}</div>}
    {message ? <p role="status" className={styles.notice}>{message}</p> : null}
    {!list.isError && !list.isPending ? <nav aria-label="Applicant result pages" className="flex items-center justify-between gap-3 text-sm">
      <button type="button" className={styles.secondary} disabled={cursors.length <= 1 || list.isFetching} onClick={() => { setCursors((values) => values.slice(0, -1)); setSelected([]) }}>Previous</button>
      <span>Page {cursors.length}</span>
      <button type="button" className={styles.secondary} disabled={!list.data?.pageInfo.hasNextPage || list.isFetching} onClick={() => { if (list.data?.pageInfo.nextCursor) setCursors((values) => [...values, list.data.pageInfo.nextCursor!]); setSelected([]) }}>Next</button>
    </nav> : null}
    <Modal isOpen={!oversight && Boolean(decision)} size="compact" title="Update selected applications?" disabled={bulk.isPending}
      actionLabel={bulk.isPending ? 'Saving…' : 'Confirm stage change'} actionDisabled={decision?.status === 'hired' && !hiredOn}
      onClose={closeDecision} onSubmit={() => {
        if (!decision) return
        bulk.mutate({ ...decision, ...(decision.status === 'hired' ? { hiredOn } : {}) }, { onSuccess: ({ updated }) => { setDecision(undefined); setSelected([]); setMessage(`${updated} ${updated === 1 ? 'application' : 'applications'} updated. Candidates were not notified.`) } })
      }} body={<div className="space-y-4"><p>Move {decision?.applications.length} applications to {STAGES.find((stage) => stage.value === decision?.status)?.label}. This does not send emails.</p>
        {decision?.status === 'hired' ? <HireDateField bulk value={hiredOn} onChange={setHiredOn} /> : null}
        {bulk.isError ? <p role="alert">{bulk.error.message}</p> : null}</div>} />
  </div>
}
