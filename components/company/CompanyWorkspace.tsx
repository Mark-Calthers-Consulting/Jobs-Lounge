'use client'
import { useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { companyBootstrap, companyDetails } from '@/api/organizations'
import { companyJob, saveCompanyJob } from '@/api/companyJobs'
import { useUser } from '@/hooks/useUsers'
import CreateJobForm from '@/components/CreateJobForm'
import CompanyJobDirectory from './CompanyJobDirectory'
import CompanyApplications from './CompanyApplications'
import CompanyApplicationReview from './CompanyApplicationReview'
import { CompanyDetails } from './CompanyDetails'
import styles from './Company.module.css'

export default function CompanyWorkspace({ organizationId, mode = 'overview', jobId, applicationId }: {
  organizationId: string; mode?: 'overview' | 'jobs' | 'create' | 'edit' | 'details' | 'applications' | 'review'; jobId?: string; applicationId?: string
}) {
  const user = useUser().data
  const router = useRouter()
  const cache = useQueryClient()
  const base = `/company/${organizationId}`
  const bootstrap = useQuery({ queryKey: ['company', user?._id, 'bootstrap'], queryFn: companyBootstrap, enabled: Boolean(user), refetchInterval: 30000 })
  const allowed = bootstrap.data?.jobsEnabled && bootstrap.data.organizations.some((org) => org._id === organizationId && org.status === 'active')
  const details = useQuery({ queryKey: ['company', user?._id, 'organization', organizationId], queryFn: () => companyDetails(organizationId), enabled: Boolean(allowed) })
  const job = useQuery({ queryKey: ['company-jobs', user?._id, organizationId, 'edit', jobId], queryFn: () => companyJob(organizationId, jobId!), enabled: Boolean(allowed && mode === 'edit' && jobId) })
  const identity = useRef({ signature: '', mutationId: '' })
  if (bootstrap.isPending || allowed && details.isPending || allowed && mode === 'edit' && job.isPending)
    return <div role="status" className={styles.panel}><span className="sr-only">Loading company workspace</span><div className="h-32 animate-pulse rounded-lg bg-slate-100" /></div>
  if (bootstrap.isError || details.isError || job.isError)
    return <p role="alert" className={`${styles.notice} ${styles.error}`}>Unable to load this workspace. <button className="underline" type="button" onClick={() => { void bootstrap.refetch(); if (allowed) void details.refetch(); if (allowed && jobId) void job.refetch() }}>Try again</button></p>
  if (!allowed || !details.data) return <div className={styles.panel}><h1 className={styles.title}>Workspace unavailable</h1><p className={styles.subtitle}>Company job access may be paused or this company is not active. Your company status and requests remain available.</p><Link className={styles.secondary} href="/company">My companies</Link></div>
  const org = details.data
  return <div key={organizationId} className="[&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_select:focus-visible]:outline-2">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
      <p className="text-lg font-semibold">{org.details.legalName}</p>
      <label className="flex flex-col gap-2 text-sm">Company
        <select aria-label="Company" value={organizationId} className={styles.input} onChange={(event) => router.push(`/company/${event.target.value}`)}>
          {bootstrap.data.organizations.filter((row) => row.status === 'active').map((row) => <option key={row._id} value={row._id}>{row.details.legalName}</option>)}
        </select>
      </label>
    </div>
    <nav aria-label="Company workspace" className="mb-4 flex flex-wrap gap-4 text-sm font-semibold text-[#003b6d]">
      {([['overview', '', 'Overview'], ['jobs', '/jobs', 'Jobs'], ['applications', '/applications', 'Applicants'], ['details', '/details', 'Company details']] as const).map(([key, path, label]) => <Link key={key} href={`${base}${path}`} aria-current={mode === key || key === 'jobs' && ['create', 'edit'].includes(mode) || key === 'applications' && mode === 'review' ? 'page' : undefined} className="rounded-md px-3 py-2 aria-[current=page]:bg-blue-50">{label}</Link>)}
      <Link className="px-3 py-2" href="/company">My companies</Link>
    </nav>
    <p className={`${styles.notice} ${styles.workspaceNotice}`}>Free pilot · {bootstrap.data.publishingEnabled ? 'Drafts stay private until you publish. Open vacancies accept applications on Jobs Lounge.' : 'Public company recruitment is paused. Draft management and applicant review remain available. Open vacancies return when recruitment resumes.'}</p>
    {mode === 'applications' ? <CompanyApplications key={`${user?._id}:${organizationId}`} organizationId={organizationId} /> : mode === 'review' && applicationId ? <CompanyApplicationReview key={`${user?._id}:${organizationId}:${applicationId}`} organizationId={organizationId} applicationId={applicationId} /> : ['create', 'edit'].includes(mode) ? job.data?.deletedAt ? <p role="alert">Restore this draft from Jobs before editing it.</p> : <CreateJobForm key={`${organizationId}:${jobId || 'new'}`} initialJob={job.data} companyWorkspace={{
      company: { name: org.details.legalName, website: org.details.website }, returnPath: `${base}/jobs`,
      save: async (data, locations) => {
        const { company: _company, status: _status, applyLink: _applyLink, ...content } = data
        void _company; void _status; void _applyLink
        const payload = { job: { ...content, ...(job.data ? { deadline: content.deadline ?? null, minimumAcademicQualification: content.minimumAcademicQualification ?? null } : {}) }, ...(job.data ? { revision: job.data.revision } : { locations }) }
        const signature = JSON.stringify(payload)
        if (identity.current.signature !== signature) identity.current = { signature, mutationId: crypto.randomUUID() }
        await saveCompanyJob(organizationId, { ...payload, mutationId: identity.current.mutationId }, jobId)
        await cache.invalidateQueries({ queryKey: ['company-jobs', user?._id, organizationId] })
      },
    }} /> : <>
      <h1 className={styles.title}>{mode === 'overview' ? 'Company overview' : mode === 'details' ? 'Company details' : 'Jobs'}</h1>
      {mode === 'details' ? <div className={styles.panel}><CompanyDetails details={org.details} /></div> : <CompanyJobDirectory key={organizationId} organizationId={organizationId} publishingEnabled={bootstrap.data.publishingEnabled === true} overview={mode === 'overview'} />}
    </>}
  </div>
}
