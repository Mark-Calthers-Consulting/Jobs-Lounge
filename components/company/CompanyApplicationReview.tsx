'use client'
import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { companyApplication, companyApplicationActivity, companySubmittedCvUrl, type CompanyApplicationActivity } from '@/api/companyApplications'
import { useUser } from '@/hooks/useUsers'
import { companyReviewKey, companyReviewRetry, useCompanyReviewMutations } from '@/hooks/useCompanyApplications'
import { STAGES, StatusBadge, stageLabel, formatDate } from '@/components/applications/workspaceUi'
import AcademicAssessmentBadge from '@/components/applications/AcademicAssessmentBadge'
import HireDateField, { displayHireDate, hireDateToday } from '@/components/applications/HireDateField'
import { usePlatformSettings } from '@/components/PlatformSettingsProvider'
import Modal from '@/components/Modal'
import type { ApplicationStatus } from '@/constants/enums'
import styles from './Company.module.css'

const safeLink = (value?: string | null) => {
  try { const url = new URL(value || ''); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : undefined }
  catch { return undefined }
}
const activityLabel = (event: CompanyApplicationActivity) => {
  if (event.type === 'note_added') return 'Private note added'
  if (event.newStatus) return `Moved from ${event.previousStatus ? stageLabel(event.previousStatus) : 'previous stage'} to ${stageLabel(event.newStatus)}`
  if (event.type === 'hire_details_changed') return 'Hire date updated'
  if (event.newPriority !== undefined) return event.newPriority ? 'Marked as priority' : 'Priority removed'
  return 'Application submitted'
}

export default function CompanyApplicationReview({ organizationId, applicationId, oversight = false }: { organizationId: string; applicationId: string; oversight?: boolean }) {
  const user = useUser().data
  const parameters = useSearchParams()
  const listPath = `${oversight ? '/admin-center/organizations' : '/company'}/${organizationId}/applications`
  const requestedReturn = parameters.get('returnTo') || ''
  const back = requestedReturn === listPath || requestedReturn.startsWith(`${listPath}?`) ? requestedReturn : listPath
  const key = companyReviewKey(user?._id, organizationId, oversight)
  const detail = useQuery({ queryKey: [...key, 'detail', applicationId], queryFn: () => companyApplication(organizationId, applicationId, oversight),
    enabled: Boolean(user), retry: companyReviewRetry, refetchInterval: 30000 })
  const { update, note: addNote } = useCompanyReviewMutations(organizationId)
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')
  const [decision, setDecision] = useState<{ status: ApplicationStatus; expectedVersion: number }>()
  const closeDecision = useCallback(() => setDecision(undefined), [])
  const [hiredOn, setHiredOn] = useState('')
  const { timeZone: defaultZone } = usePlatformSettings()
  const application = detail.data?.application
  const timeZone = detail.data?.timeZone || defaultZone
  return <section className={styles.review} aria-label="Company application review">
    <Link className="inline-block rounded text-sm font-semibold text-[#003b6d] underline" href={back}>← Back to applicants</Link>
    {detail.isPending ? <div role="status" className={styles.panel}><span className="sr-only">Loading application</span><div className="h-64 animate-pulse rounded-lg bg-slate-100" /></div>
      : detail.isError || !application ? <p role="alert" className={`${styles.notice} ${styles.error}`}>{detail.error?.message || 'Application unavailable.'} <button type="button" className="underline" onClick={() => void detail.refetch()}>Try again</button></p>
      : <>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0"><h1 className={`${styles.title} wrap-break-word`}>{application.candidateSnapshot?.name || 'Unnamed candidate'}</h1>
            <p className={styles.subtitle}>{detail.data.job.title} · {detail.data.job.location}{detail.data.job.deletedAt ? ' · Archived vacancy' : ''}</p>
            <p className="mt-2 text-sm text-slate-600">Applied {formatDate(application.createdAt, timeZone)}</p></div>
          <div className="flex flex-wrap items-center gap-3"><StatusBadge status={application.status} />{application.priority ? <span className="text-sm font-semibold text-amber-800">Priority</span> : null}
            {!oversight ? <button className={styles.secondary} type="button" disabled={update.isPending} onClick={() => {
              setMessage('')
              update.mutate({ applicationId, expectedVersion: application.workflowVersion, priority: !application.priority }, { onSuccess: () => setMessage(application.priority ? 'Priority removed.' : 'Marked as priority.') })
            }}>{application.priority ? 'Remove priority' : 'Mark priority'}</button> : null}</div>
        </div>
        {message ? <p role="status" className={styles.notice}>{message}</p> : null}
        {update.isError && !decision ? <p role="alert" className={`${styles.notice} ${styles.error}`}>{update.error.message}</p> : null}
        <div className="mt-6 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-4">
            <section className={styles.reviewPanel} aria-labelledby="application-candidate-details">
              <h2 className={styles.heading} id="application-candidate-details">Candidate details</h2>
              <p className="mt-2 text-sm text-slate-600">These details follow the candidate’s profile updates. Access is limited to this application.</p>
              <dl className={styles.detailGrid}>
                <div><dt>Email</dt><dd>{application.candidateSnapshot?.email ? <a className="text-[#003b6d] underline" href={`mailto:${application.candidateSnapshot.email}`}>{application.candidateSnapshot.email}</a> : 'Not provided'}</dd></div>
                <div><dt>Telephone</dt><dd>{application.candidateSnapshot?.telephone ? <a className="text-[#003b6d] underline" href={`tel:${application.candidateSnapshot.telephone}`}>{application.candidateSnapshot.telephone}</a> : 'Not provided'}</dd></div>
                <div><dt>Highest qualification</dt><dd>{application.candidateSnapshot?.highestEducation || 'Not provided'}</dd></div>
                <div><dt>Post NYSC experience</dt><dd>{application.candidateSnapshot?.postNyscExperience === undefined ? 'Not provided' : `${application.candidateSnapshot.postNyscExperience} years`}</dd></div>
                <div><dt>NYSC status</dt><dd>{application.candidateSnapshot?.nyscStatus?.replaceAll('-', ' ') || 'Not provided'}</dd></div>
                <div><dt>Profile</dt><dd>{application.candidateSnapshot?.profileCompleted === undefined ? 'Not available' : application.candidateSnapshot.profileCompleted ? 'Complete' : 'Incomplete'}</dd></div>
              </dl>
            </section>
            <section className={styles.reviewPanel} aria-labelledby="submitted-documents-heading">
              <h2 className={styles.heading} id="submitted-documents-heading">Submitted documents</h2>
              <p className="mt-2 text-sm text-slate-600">Saved with this application. Replacing a profile CV does not replace a previously submitted document.</p>
              <div className={styles.actions}>
                {application.cvSource === 'uploaded' ? <a className={styles.button} target="_blank" rel="noopener noreferrer" href={companySubmittedCvUrl(organizationId, applicationId, oversight)}>Open uploaded CV</a>
                  : application.cvSource === 'external' && safeLink(application.externalCvLink) ? <a className={styles.button} target="_blank" rel="noopener noreferrer" href={safeLink(application.externalCvLink)}>Open external CV link</a>
                  : <p className="text-sm text-slate-600">No accessible submitted CV recorded.</p>}
                {safeLink(application.coverLetterLink) ? <a className={styles.secondary} target="_blank" rel="noopener noreferrer" href={safeLink(application.coverLetterLink)}>Open submitted cover letter</a> : null}
              </div>
              {application.uploadedCv ? <p className="mt-3 text-sm text-slate-600 wrap-break-word">{application.uploadedCv.filename} · {Math.max(1, Math.round(application.uploadedCv.bytes / 1024))} KB</p> : null}
              {application.cvSource === 'external' ? <p className="mt-3 text-sm text-slate-600">External link access is not checked automatically. The link may require the candidate to change its sharing permissions.</p> : null}
              {application.note ? <div className="mt-4"><h3 className="font-semibold">Applicant’s message</h3><p className="mt-2 whitespace-pre-wrap text-sm wrap-break-word">{application.note}</p></div> : null}
            </section>
            {application.academicAssessment && application.academicAssessment.result !== 'not-required' ? <section className={styles.reviewPanel} aria-labelledby="company-academic-assessment">
              <div className="flex flex-wrap justify-between gap-3"><h2 id="company-academic-assessment" className={styles.heading}>Academic assessment</h2><AcademicAssessmentBadge result={application.academicAssessment.result} /></div>
              <dl className={styles.detailGrid}><div><dt>Qualification assessed</dt><dd>{application.academicAssessment.candidateQualification || 'Not provided'}</dd></div><div><dt>Vacancy minimum</dt><dd>{application.academicAssessment.minimumQualification || 'Not specified'}</dd></div></dl>
              <p className="mt-4 text-sm text-slate-600">This saved assessment does not change when the candidate updates their profile.</p>
            </section> : null}
          </div>
          <div className="min-w-0 space-y-4">
            {oversight ? <section className={styles.reviewPanel}><h2 className={styles.heading}>Review stage</h2><p className="mt-4">{stageLabel(application.status)}</p>{application.hiredOn ? <p className="mt-2 text-sm">Hired {displayHireDate(application.hiredOn)}</p> : null}<p className="mt-3 text-sm text-slate-600">Read only. Recruitment changes are managed by the company.</p></section> : <><section className={styles.reviewPanel} aria-labelledby="company-review-stage">
              <h2 id="company-review-stage" className={styles.heading}>Review stage</h2>
              <label className={`${styles.field} mt-4`}>Move application to<select value={application.status} disabled={update.isPending} onChange={(event) => {
                update.reset(); setHiredOn(application.hiredOn || hireDateToday(timeZone))
                setDecision({ status: event.target.value as ApplicationStatus, expectedVersion: application.workflowVersion })
              }}>{STAGES.map((stage) => <option key={stage.value} value={stage.value}>{stage.label}</option>)}</select></label>
              <p className="mt-3 text-sm text-slate-600">Stage changes are private. Candidates are not notified.</p>
              {application.status === 'hired' && application.hiredOn ? <div className="mt-4 text-sm"><p className="font-semibold">Hired {displayHireDate(application.hiredOn)}</p><button type="button" className="mt-2 rounded font-semibold text-[#003b6d] underline" disabled={update.isPending} onClick={() => {
                update.reset(); setHiredOn(application.hiredOn!); setDecision({ status: 'hired', expectedVersion: application.workflowVersion })
              }}>Edit hire date</button></div> : null}
            </section>
            <section className={styles.reviewPanel} aria-labelledby="company-private-note">
              <h2 id="company-private-note" className={styles.heading}>Private note</h2>
              <form className="mt-4 space-y-3" onSubmit={(event) => {
                event.preventDefault(); setMessage('')
                if (!note.trim()) return
                addNote.mutate({ applicationId, note: note.trim() }, { onSuccess: () => { setNote(''); setMessage('Private note added.') } })
              }}><label className={styles.field}>Review note<textarea required maxLength={5000} value={note} onChange={(event) => setNote(event.target.value)} disabled={addNote.isPending} aria-describedby="company-note-help" /></label>
                <p id="company-note-help" className="text-sm text-slate-600">Visible within this company’s recruitment workspace, not to the candidate.</p>
                <button type="submit" className={styles.button} disabled={addNote.isPending || !note.trim()}>{addNote.isPending ? 'Saving…' : 'Add note'}</button>
                {addNote.isError ? <p role="alert" className="text-sm text-red-800">{addNote.error.message}</p> : null}
              </form>
            </section></>}
          </div>
        </div>
        <ApplicationActivity organizationId={organizationId} applicationId={applicationId} timeZone={timeZone} oversight={oversight} />
      </>}
    <Modal isOpen={!oversight && Boolean(decision)} size="compact" title={decision?.status === 'hired' ? 'Record hire' : 'Change review stage?'}
      actionLabel={update.isPending ? 'Saving…' : decision?.status === 'hired' ? 'Save hire' : 'Confirm stage change'} disabled={update.isPending}
      actionDisabled={decision?.status === 'hired' && !hiredOn} onClose={closeDecision} onSubmit={() => {
        if (!decision) return
        update.mutate({ applicationId, ...decision, ...(decision.status === 'hired' ? { hiredOn } : {}) }, { onSuccess: () => { setDecision(undefined); setMessage('Application updated. The candidate was not notified.') } })
      }} body={<div className="space-y-4"><p>Move this application to {decision ? stageLabel(decision.status) : ''}. This does not send an email.</p>
        {decision?.status === 'hired' ? <HireDateField value={hiredOn} onChange={setHiredOn} /> : null}
        {update.isError ? <p role="alert">{update.error.message}</p> : null}</div>} />
  </section>
}

function ApplicationActivity({ organizationId, applicationId, timeZone, oversight }: { organizationId: string; applicationId: string; timeZone: string; oversight: boolean }) {
  const user = useUser().data
  const activity = useInfiniteQuery({ queryKey: [...companyReviewKey(user?._id, organizationId, oversight), 'activity', applicationId],
    queryFn: ({ pageParam }) => companyApplicationActivity(organizationId, applicationId, pageParam, oversight),
    initialPageParam: undefined as string | undefined, getNextPageParam: (page) => page.pageInfo.nextCursor || undefined,
    enabled: Boolean(user), retry: companyReviewRetry, refetchInterval: 30000 })
  const events = activity.data?.pages.flatMap((page) => page.data) ?? []
  return <section className={`${styles.reviewPanel} mt-4`} aria-labelledby="company-application-activity"><h2 id="company-application-activity" className={styles.heading}>Activity</h2>
    {activity.isPending ? <p role="status" className="mt-4 text-sm">Loading activity…</p> : activity.isError ? <p role="alert" className={`${styles.notice} ${styles.error}`}>Activity could not be loaded. <button type="button" className="underline" onClick={() => void activity.refetch()}>Retry activity</button></p>
      : events.length ? <ol className={styles.history}>{events.map((event) => <li key={event._id} className="rounded-lg border border-slate-200 p-3"><div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{activityLabel(event)}</p><time dateTime={event.createdAt} className="text-xs text-slate-600">{formatDate(event.createdAt, timeZone)}</time></div>{event.newHiredOn ? <p className="mt-2">Hire date: {displayHireDate(event.newHiredOn)}</p> : null}{event.note ? <p className="mt-2 whitespace-pre-wrap wrap-break-word">{event.note}</p> : null}</li>)}</ol>
        : <p className="mt-4 text-sm text-slate-600">No activity recorded yet.</p>}
    {activity.hasNextPage ? <button type="button" className={`${styles.secondary} mt-4`} disabled={activity.isFetchingNextPage} onClick={() => void activity.fetchNextPage()}>{activity.isFetchingNextPage ? 'Loading…' : 'Load earlier activity'}</button> : null}
  </section>
}
