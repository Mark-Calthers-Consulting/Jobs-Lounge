'use client'

import { APPLICATION_STATUSES } from '@/constants/enums'
import { stageLabel } from '@/components/applications/workspaceUi'
import { useAdminCandidate, useCandidateApplications, useDeleteCandidateAccount } from '@/hooks/useAdmin'
import { useUser } from '@/hooks/useUsers'
import PaginationControls from '@/components/PaginationControls'
import Modal from '@/components/Modal'
import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { FiAlertTriangle, FiArrowLeft, FiExternalLink, FiMail, FiPhone, FiTrash2 } from 'react-icons/fi'
import { usePlatformSettings } from '@/components/PlatformSettingsProvider'
import { formatDateInTimeZone } from '@/utils/dateTime'
import { toast } from 'sonner'
import { useQuery } from '@tanstack/react-query'
import { applicationCvUrl, candidateCvUrl, getCandidateCvs } from '@/api/cvs'

const formatDate = (value: string | undefined, timeZone: string, options?: Intl.DateTimeFormatOptions) => value
    ? formatDateInTimeZone(value, timeZone, options)
    : 'Not provided'

const formatActivityDate = (value: string | null | undefined, timeZone: string) => value
    ? formatDateInTimeZone(value, timeZone, { dateStyle: 'medium', timeStyle: 'short' })
    : 'Not recorded yet'

const formatCalendarDate = (value?: string) => {
    if (!value) return 'Not provided'
    const [year, month, day] = value.slice(0, 10).split('-').map(Number)
    if (!year || !month || !day) return 'Not provided'
    return new Intl.DateTimeFormat('en-NG', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, day)))
}

const displayValue = (value: unknown) => {
    if (value === null || value === undefined || value === '') return 'Not provided'
    if (typeof value === 'string') return value.replaceAll('-', ' ')
    return String(value)
}

const safeHttpUrl = (value?: string) => {
    if (!value) return undefined
    try {
        const url = new URL(value)
        return ['http:', 'https:'].includes(url.protocol) ? url.toString() : undefined
    } catch {
        return undefined
    }
}

const Detail = ({ label, value }: { label: string; value: unknown }) => (
    <div>
        <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</dt>
        <dd className="mt-1 text-sm text-gray-900">{displayValue(value)}</dd>
    </div>
)

const DocumentLink = ({ href, children, uploaded = false }: { href?: string; children: string; uploaded?: boolean }) => {
    // Only app-built file routes may be relative. Candidate-provided links still require HTTP(S).
    const safeHref = uploaded && href?.startsWith('/') && !href.startsWith('//') ? href : safeHttpUrl(href)
    return safeHref ? (
        <a href={safeHref} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 break-words text-sm font-semibold text-[#184aa2] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]">
            <span className="min-w-0 break-words">{children}</span><FiExternalLink aria-hidden="true" className="shrink-0" />
        </a>
    ) : <span className="text-sm text-gray-500">{children} {href ? 'unavailable' : 'not provided'}</span>
}

const CandidateProfileClient = ({ candidateId }: { candidateId: string }) => {
    const router = useRouter()
    const { timeZone } = usePlatformSettings()
    const currentUser = useUser()
    const [applicationPage, setApplicationPage] = useState(1)
    const [applicationStatus, setApplicationStatus] = useState('')
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [confirmationEmail, setConfirmationEmail] = useState('')
    const [deleteError, setDeleteError] = useState('')
    const candidateQuery = useAdminCandidate(candidateId)
    const uploadedCvs = useQuery({
        queryKey: ['candidateCvs', candidateId],
        queryFn: () => getCandidateCvs(candidateId),
    })
    const deleteCandidate = useDeleteCandidateAccount()
    const applicationsQuery = useCandidateApplications(
        candidateId,
        applicationPage,
        applicationStatus || undefined,
    )

    if (candidateQuery.isLoading) return <p role="status">Loading candidate profile…</p>
    if (candidateQuery.isError || !candidateQuery.data) {
        return (
            <div className="space-y-4">
                <Link href="/admin-center/candidates" className="inline-flex items-center gap-2 text-sm font-semibold text-[#184aa2] hover:underline"><FiArrowLeft aria-hidden="true" />Back to candidates</Link>
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">{candidateQuery.error?.message || 'Unable to load candidate.'}</p>
            </div>
        )
    }

    const { candidate, applicationSummary, duplicateSignal, classification } = candidateQuery.data
    const isRegisteredUser = classification === 'registered-user'
    const directoryHref = isRegisteredUser
        ? '/admin-center/candidates?view=registered'
        : '/admin-center/candidates'
    const completion = candidate.profileCompletion
    const confirmationMatches = confirmationEmail.trim().toLowerCase()
        === candidate.email.trim().toLowerCase()
    const canViewAccountActivity = currentUser.data?.role === 'super-admin'

    const closeDeleteDialog = () => {
        if (deleteCandidate.isPending) return
        setDeleteOpen(false)
        setConfirmationEmail('')
        setDeleteError('')
    }

    const confirmDeletion = async () => {
        if (!confirmationMatches) return
        setDeleteError('')
        try {
            const result = await deleteCandidate.mutateAsync({
                candidateId,
                confirmationEmail,
            })
            if (result.cvCleanupPending) {
                toast.warning('Account deleted, but stored CV cleanup is pending. Run the orphan-CV cleanup on the backend.')
            } else {
                toast.success(
                    `${isRegisteredUser ? 'Registered user' : 'Candidate'} deleted with ${result.deletedApplications} ${result.deletedApplications === 1 ? 'application' : 'applications'}.`,
                )
            }
            router.replace(directoryHref)
        } catch (error) {
            const message = error instanceof Error
                ? error.message
                : 'Unable to delete candidate account.'
            setDeleteError(message)
            toast.error(message)
        }
    }

    return (
        <div className="mx-auto max-w-6xl space-y-5">
            <Link href={directoryHref} className="inline-flex items-center gap-2 text-sm font-semibold text-[#184aa2] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]">
                <FiArrowLeft aria-hidden="true" />Back to {isRegisteredUser ? 'registered users' : 'candidates'}
            </Link>

            <header className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-bold text-gray-950 sm:text-3xl">{candidate.name || 'Unnamed candidate'}</h1>
                            {isRegisteredUser && (
                                <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
                                    Registered user · No applications
                                </span>
                            )}
                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${completion.complete ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                                {completion.complete ? 'Profile complete' : `${completion.percentage}% complete`}
                            </span>
                            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${candidate.emailVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                                {candidate.emailVerified ? 'Email verified' : 'Email not verified'}
                            </span>
                        </div>
                        <p className="mt-2 text-sm text-gray-600">Joined {formatDate(candidate.createdAt, timeZone)} · Updated {formatDate(candidate.updatedAt, timeZone)}</p>
                        {canViewAccountActivity && (
                            <p className="mt-1 text-sm text-gray-600">
                                Last active {formatActivityDate(candidate.lastActiveAt, timeZone)}
                                {' · '}Last login {formatActivityDate(candidate.lastLoginAt, timeZone)}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <a href={`mailto:${candidate.email}`} className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"><FiMail aria-hidden="true" />Email</a>
                        <a href={`tel:${candidate.telephone}`} className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"><FiPhone aria-hidden="true" />Call</a>
                        {candidate.whatsapp && <a href={`https://wa.me/${candidate.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-md bg-[#184aa2] px-3 py-2 text-sm font-semibold text-white hover:bg-[#123d87]">WhatsApp</a>}
                    </div>
                </div>
            </header>

            {duplicateSignal.possibleDuplicate && (
                <section
                    aria-labelledby="possible-duplicate-title"
                    className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950"
                >
                    <FiAlertTriangle aria-hidden="true" className="mt-0.5 shrink-0" />
                    <div>
                        <h2 id="possible-duplicate-title" className="font-semibold">Possible duplicate candidate</h2>
                        <p className="mt-1 text-sm">
                            Another candidate profile has the same {duplicateSignal.matchFields.join(' and ')}.
                            Review the records manually; no profiles have been linked or merged.
                        </p>
                    </div>
                </section>
            )}

            {!isRegisteredUser && <section aria-labelledby="application-summary-title" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-xl border border-gray-200 bg-white p-4">
                    <h2 id="application-summary-title" className="text-sm text-gray-500">All applications</h2>
                    <p className="mt-2 text-2xl font-bold text-gray-950">{applicationSummary.total}</p>
                </div>
                {APPLICATION_STATUSES.map((status) => (
                    <div key={status} className="rounded-xl border border-gray-200 bg-white p-4">
                        <p className="text-sm text-gray-500">{stageLabel(status)}</p>
                        <p className="mt-2 text-2xl font-bold text-gray-950">{applicationSummary.byStatus[status]}</p>
                    </div>
                ))}
            </section>}

            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="space-y-5">
                    <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6">
                        <h2 className="text-lg font-semibold text-gray-950">Professional profile</h2>
                        <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                            <Detail label="Highest education" value={candidate.highestEducation} />
                            <Detail label="Post-NYSC experience" value={candidate.postNyscExperience !== undefined ? `${candidate.postNyscExperience} years` : undefined} />
                            <Detail label="NYSC status" value={candidate.nyscStatus} />
                            <Detail label="NYSC completion year" value={candidate.yearCompletedNysc} />
                        </dl>
                    </section>

                    {!isRegisteredUser && <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                        <div className="flex flex-col gap-3 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                            <div><h2 className="text-lg font-semibold text-gray-950">Application history</h2><p className="mt-1 text-sm text-gray-600">CVs are saved when each application is submitted. Updating a profile CV does not replace these documents.</p></div>
                            <label className="text-sm font-medium text-gray-700">
                                <span className="sr-only">Filter application history by status</span>
                                <select
                                    value={applicationStatus}
                                    onChange={(event) => {
                                        setApplicationStatus(event.target.value)
                                        setApplicationPage(1)
                                    }}
                                    className="rounded-md border border-gray-300 bg-white px-3 py-2 capitalize"
                                >
                                    <option value="">All statuses</option>
                                    {APPLICATION_STATUSES.map((status) => <option key={status} value={status}>{stageLabel(status)}</option>)}
                                </select>
                            </label>
                        </div>
                        {applicationsQuery.isLoading && <p role="status" className="p-6 text-gray-600">Loading applications…</p>}
                        {applicationsQuery.isError && <p role="alert" className="m-5 rounded bg-red-50 p-3 text-red-700">{applicationsQuery.error.message}</p>}
                        {!applicationsQuery.isLoading && !applicationsQuery.isError && (
                            <>
                                <div className="divide-y divide-gray-100">
                                    {applicationsQuery.data?.data.map((application) => (
                                        <article key={application._id} className="p-5">
                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                                <div>
                                                    <h3 className="font-semibold text-gray-950">{application.job?.title || 'Vacancy no longer available'}</h3>
                                                    <p className="mt-1 text-sm text-gray-600">{application.job?.company?.name || 'Company not available'} · Applied {formatDate(application.createdAt, timeZone)}</p>
                                                </div>
                                                <span className="w-fit rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700">{stageLabel(application.status)}</span>
                                                {application.status === 'hired' && application.hiredOn && <span className="text-sm text-cyan-800">Hired on {formatCalendarDate(application.hiredOn)}</span>}
                                            </div>
                                            {application.note && <div className="mt-4 rounded-md bg-gray-50 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Candidate note</p><p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">{application.note}</p></div>}
                                            <div className="mt-4 flex flex-wrap gap-4">
                                                {application.cvDocumentId || application.cvLink
                                                    ? <DocumentLink uploaded={Boolean(application.cvDocumentId)} href={application.cvDocumentId ? applicationCvUrl(application._id) : application.cvLink}>{application.cvDocumentId ? 'Submitted CV (uploaded file)' : 'Submitted CV (external link)'}</DocumentLink>
                                                    : <span className="text-sm text-gray-500">No submitted CV</span>}
                                                {application.coverLetterLink && <DocumentLink href={application.coverLetterLink}>Submitted cover letter</DocumentLink>}
                                            </div>
                                            {!application.cvDocumentId && application.cvLink && <p className="mt-2 text-xs text-gray-500">External link access is not checked automatically.</p>}
                                        </article>
                                    ))}
                                    {!applicationsQuery.data?.data.length && <p className="p-8 text-center text-gray-500">No applications found.</p>}
                                </div>
                                <PaginationControls pagination={applicationsQuery.data?.pagination} onPageChange={setApplicationPage} />
                            </>
                        )}
                    </section>}
                </div>

                <aside className="space-y-5">
                    <section className="rounded-xl border border-gray-200 bg-white p-5">
                        <h2 className="font-semibold text-gray-950">Contact</h2>
                        <dl className="mt-4 space-y-4">
                            <Detail label="Email" value={candidate.email} />
                            <div>
                                <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Email verification</dt>
                                <dd className="mt-1 text-sm text-gray-900">
                                    {candidate.emailVerifiedAt
                                        ? `Verified ${formatActivityDate(candidate.emailVerifiedAt, timeZone)}`
                                        : 'Not verified'}
                                </dd>
                            </div>
                            {canViewAccountActivity && (
                                <Link href="/admin-center/analytics?tab=emails" className="inline-flex text-sm font-semibold text-[#184aa2] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]">
                                    Open email diagnostics
                                </Link>
                            )}
                            <Detail label="Telephone" value={candidate.telephone} />
                            <Detail label="WhatsApp" value={candidate.whatsapp} />
                        </dl>
                    </section>
                    <section className="rounded-xl border border-gray-200 bg-white p-5">
                        <h2 className="font-semibold text-gray-950">Current profile documents</h2>
                        <div className="mt-4 flex flex-col items-start gap-3">
                            {uploadedCvs.isLoading && <p role="status" className="text-sm text-gray-500">Loading CVs…</p>}
                            {uploadedCvs.isError && <p role="alert" className="text-sm text-red-700">Could not load uploaded CVs. <button type="button" onClick={() => void uploadedCvs.refetch()} className="font-semibold underline">Try again</button></p>}
                            {uploadedCvs.data?.map((cv) => <div key={cv.id} className="min-w-0 max-w-full"><DocumentLink uploaded href={candidateCvUrl(candidateId, cv.id)}>{cv.name}</DocumentLink><p className="mt-1 break-words text-xs text-gray-500">Uploaded file{cv.originalName && cv.originalName !== cv.name ? ` · ${cv.originalName}` : ''}</p></div>)}
                            {candidate.cvLink && <div><DocumentLink href={candidate.cvLink}>External CV link</DocumentLink><p className="mt-1 text-xs text-gray-500">External link access is not checked automatically.</p></div>}
                            {uploadedCvs.data?.length === 0 && !candidate.cvLink && <p className="text-sm text-gray-500">No CV on profile</p>}
                            <DocumentLink href={candidate.coverLetterLink}>Profile cover letter</DocumentLink>
                        </div>
                    </section>
                    <details className="group rounded-xl border border-gray-200 bg-white p-5">
                        <summary className="cursor-pointer font-semibold text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]">Personal details</summary>
                        <p className="mt-2 text-xs text-gray-500">Details provided by the candidate.</p>
                        <dl className="mt-5 space-y-4">
                            <Detail label="Other name" value={candidate.otherName} />
                            <Detail label="Gender" value={candidate.gender === 'prefer-not-to-say' ? 'Prefer not to say' : candidate.gender} />
                            <Detail label="Date of birth" value={candidate.dob ? formatCalendarDate(candidate.dob) : undefined} />
                            <Detail label="Marital status" value={candidate.maritalStatus} />
                            <Detail label="Residential address" value={candidate.residentialAddress} />
                        </dl>
                    </details>
                </aside>
            </div>

            {currentUser.data?.role === 'super-admin' ? (
                <section
                    aria-labelledby="delete-candidate-title"
                    className="border-t border-red-200 pt-6"
                >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="max-w-2xl">
                            <h2 id="delete-candidate-title" className="font-semibold text-gray-950">
                                Delete candidate account
                            </h2>
                            <p className="mt-1 text-sm leading-6 text-gray-600">
                                Use this only for test or duplicate accounts. It permanently removes the
                                account and {applicationSummary.total} associated {applicationSummary.total === 1 ? 'application' : 'applications'}.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setDeleteOpen(true)}
                            className="inline-flex w-fit items-center gap-2 rounded-md border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
                        >
                            <FiTrash2 aria-hidden="true" />Delete candidate
                        </button>
                    </div>
                </section>
            ) : null}

            <Modal
                isOpen={deleteOpen}
                onClose={closeDeleteDialog}
                onSubmit={() => void confirmDeletion()}
                title="Delete candidate permanently?"
                actionLabel={deleteCandidate.isPending ? 'Deleting…' : 'Delete candidate permanently'}
                actionTone="danger"
                actionDisabled={!confirmationMatches}
                disabled={deleteCandidate.isPending}
                size="compact"
                body={(
                    <div className="space-y-4">
                        <p className="text-sm leading-6 text-white/80">
                            This permanently deletes <strong className="text-white">{candidate.name || candidate.email}</strong>,
                            their {applicationSummary.total} {applicationSummary.total === 1 ? 'application' : 'applications'},
                            submitted document links, saved jobs and onboarding data. This cannot be undone.
                        </p>
                        <div>
                            <label htmlFor="candidate-delete-email" className="block text-sm font-medium text-white">
                                Type {candidate.email} to confirm
                            </label>
                            <input
                                id="candidate-delete-email"
                                type="email"
                                autoComplete="off"
                                value={confirmationEmail}
                                onChange={(event) => setConfirmationEmail(event.target.value)}
                                disabled={deleteCandidate.isPending}
                                className="mt-2 w-full rounded-md border border-white/25 bg-white px-3 py-2 text-sm text-gray-950 focus:border-white focus:outline-none"
                            />
                        </div>
                        {deleteError ? (
                            <p role="alert" className="rounded-md bg-red-950/60 p-3 text-sm text-red-100">
                                {deleteError}
                            </p>
                        ) : null}
                    </div>
                )}
                footer={(
                    <button
                        type="button"
                        onClick={closeDeleteDialog}
                        disabled={deleteCandidate.isPending}
                        className="w-full rounded-md border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-60"
                    >
                        Keep candidate
                    </button>
                )}
            />
        </div>
    )
}

export default CandidateProfileClient
