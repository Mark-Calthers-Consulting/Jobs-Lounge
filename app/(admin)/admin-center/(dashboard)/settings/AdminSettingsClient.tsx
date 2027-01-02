'use client'
import FeaturedLimitSettings from '@/components/FeaturedLimitSettings'

import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState, type KeyboardEvent } from 'react'
import {
    FiArrowRight,
    FiCheckCircle,
    FiClock,
    FiLock,
    FiLogOut,
    FiMail,
    FiSave,
    FiSend,
    FiShield,
    FiUser,
    FiUserPlus,
} from 'react-icons/fi'
import { toast } from 'sonner'

import { useEmailVerificationRequest } from '@/hooks/useAuth'
import { useSignOutAllTeamMembers } from '@/hooks/useAdmin'
import {
    useOrganizationSettings,
    useUpdateOrganizationSettings,
} from '@/hooks/useSettings'
import { useUser } from '@/hooks/useUsers'
import type {
    OrganizationSettings,
    StaffSessionDurationHours,
    StaffSessionDurationPolicy,
} from '@/types/types'
import Modal from '@/components/Modal'
import CandidateEmailAccessSettings from '@/components/team-emails/CandidateEmailAccessSettings'
import CompanyRegistrationSettings from '@/components/organizations/CompanyRegistrationSettings'
import CompanyJobSettings from '@/components/organizations/CompanyJobSettings'

const roleLabel = (role?: string) => {
    if (role === 'organization-manager') return 'Organization Manager'
    if (role === 'super-admin') return 'Super administrator'
    if (role === 'recruiter') return 'Recruiter'
    return 'Administrator'
}

const permissionsFor = (role?: string) => {
    if (role === 'organization-manager') return ['Review company access requests', 'Manage external company access', 'Add internal organization notes']
    if (role === 'super-admin') {
        return ['Manage vacancies', 'Review applications', 'View candidates', 'Manage blog posts', 'Archive vacancies', 'Manage the staff team', 'Manage organization settings']
    }
    if (role === 'recruiter') {
        return ['Manage vacancies', 'Review applications', 'View candidates', 'Archive and restore vacancies', 'Manage blog posts']
    }
    return ['Create vacancies', 'Edit vacancies', 'Publish and close vacancies']
}

const PersonalSettings = () => {
    const userQuery = useUser()
    const verification = useEmailVerificationRequest()
    const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null)

    if (userQuery.isLoading) return <p role="status">Loading account settings…</p>
    if (userQuery.isError || !userQuery.data) {
        return <p role="alert" className="text-red-700">Unable to load your account settings.</p>
    }
    const user = userQuery.data

    const sendVerification = async () => {
        setMessage(null)
        try {
            setMessage({ tone: 'success', text: await verification.mutateAsync() })
        } catch (error) {
            setMessage({ tone: 'error', text: error instanceof Error ? error.message : 'Unable to send verification email.' })
        }
    }
    return (
        <div className="space-y-6">
            {message ? (
                <p role={message.tone === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${message.tone === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                    {message.text}
                </p>
            ) : null}

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white" aria-labelledby="staff-account-heading">
                <div className="border-b border-gray-100 px-5 py-5 sm:px-6">
                    <div className="flex items-start gap-3">
                        <span aria-hidden="true" className="grid size-10 place-items-center rounded-lg bg-blue-50 text-[#184aa2]"><FiUser /></span>
                        <div>
                            <h2 id="staff-account-heading" className="text-lg font-semibold text-gray-950">Staff account</h2>
                            <p className="mt-1 text-sm text-gray-600">Your identity, role, and account verification.</p>
                        </div>
                    </div>
                </div>
                <div className="divide-y divide-gray-100">
                    <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div>
                            <p className="font-semibold text-gray-950">{user.name || [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Staff member'}</p>
                            <p className="mt-1 break-all text-sm text-gray-600">{user.email}</p>
                            <span className={`mt-2 inline-flex items-center gap-1.5 text-xs font-semibold ${user.emailVerified ? 'text-emerald-700' : 'text-amber-700'}`}>
                                {user.emailVerified ? <FiCheckCircle aria-hidden="true" /> : null}
                                {user.emailVerified ? 'Email verified' : 'Email verification required'}
                            </span>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            {!user.emailVerified ? (
                                <button type="button" onClick={() => void sendVerification()} disabled={verification.isPending} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-gray-300 px-3.5 text-sm font-semibold text-[#003B6D] disabled:opacity-60">
                                    <FiSend aria-hidden="true" />{verification.isPending ? 'Sending…' : 'Send verification'}
                                </button>
                            ) : null}
                            <Link href="/admin-center/profile" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-gray-300 px-3.5 text-sm font-semibold text-[#003B6D]">
                                Edit profile <FiArrowRight aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                    <div className="px-5 py-5 sm:px-6">
                        <div className="flex items-center gap-2">
                            <FiShield aria-hidden="true" className="text-[#184aa2]" />
                            <p className="font-semibold text-gray-950">{roleLabel(user.role)}</p>
                        </div>
                        {user.organizationManagementEnabled && ['admin', 'recruiter'].includes(user.role) ? (
                            <p className="mt-2 text-sm text-[#003B6D]">Additional access: Organization management</p>
                        ) : null}
                        <ul className="mt-3 grid gap-2 text-sm text-gray-600 sm:grid-cols-2">
                            {permissionsFor(user.role).map((permission) => (
                                <li key={permission} className="flex items-start gap-2">
                                    <FiCheckCircle aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-600" />
                                    {permission}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </section>

            <section className="rounded-xl border border-gray-200 bg-white px-5 py-5 sm:px-6" aria-labelledby="staff-password-heading">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3.5">
                        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-[#184aa2]"><FiLock /></span>
                        <div>
                            <h2 id="staff-password-heading" className="text-lg font-semibold text-gray-950">Password</h2>
                            <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600">Update your password securely by confirming your current password first.</p>
                        </div>
                    </div>
                    <Link href="/admin-center/settings/change-password" className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md bg-[#003B6D] px-4 text-sm font-semibold text-white">
                        Change password
                    </Link>
                </div>
            </section>
        </div>
    )
}

const TIME_ZONE_SUGGESTIONS = [
    'Africa/Lagos',
    'Africa/Accra',
    'Africa/Johannesburg',
    'Europe/London',
    'America/New_York',
    'UTC',
]

const SESSION_DURATION_OPTIONS: Array<{
    label: string
    value: StaffSessionDurationHours
}> = [
    { label: '8 hours', value: 8 },
    { label: '24 hours', value: 24 },
    { label: '3 days', value: 72 },
    { label: '7 days', value: 168 },
    { label: '30 days', value: 720 },
]

const DEFAULT_STAFF_SESSION_POLICY: StaffSessionDurationPolicy = {
    admin: 720,
    recruiter: 720,
    superAdmin: 720,
}

const OrganizationSettingsPanel = () => {
    const query = useOrganizationSettings()
    const update = useUpdateOrganizationSettings()
    const signOutTeam = useSignOutAllTeamMembers()
    const [supportEmail, setSupportEmail] = useState<string | null>(null)
    const [timeZone, setTimeZone] = useState<string | null>(null)
    const [sectionError, setSectionError] = useState<string | null>(null)
    const [registrationError, setRegistrationError] = useState<string | null>(null)
    const [academicEnforcementError, setAcademicEnforcementError] = useState<string | null>(null)
    const [sessionPolicy, setSessionPolicy] = useState<StaffSessionDurationPolicy | null>(null)
    const [sessionPolicyError, setSessionPolicyError] = useState<string | null>(null)
    const [confirmTeamSignOut, setConfirmTeamSignOut] = useState(false)
    const [confirmRegistrationPause, setConfirmRegistrationPause] = useState(false)
    const [confirmAcademicEnforcement, setConfirmAcademicEnforcement] = useState(false)

    if (query.isLoading) return <p role="status">Loading organization settings…</p>
    if (query.isError || !query.data) {
        return (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
                Unable to load organization settings.
                <button type="button" onClick={() => void query.refetch()} className="ml-2 font-semibold underline">Try again</button>
            </div>
        )
    }
    const supportEmailValue = supportEmail ?? query.data.supportEmail
    const timeZoneValue = timeZone ?? query.data.timeZone
    const candidateRegistrationEnabled = query.data.candidateRegistrationEnabled !== false
    const academicQualificationEnforcementEnabled =
        query.data.academicQualificationEnforcementEnabled === true
    const savedSessionPolicy = query.data.staffSessionDurationHours || DEFAULT_STAFF_SESSION_POLICY
    const sessionPolicyValue = sessionPolicy || savedSessionPolicy

    const save = async (payload: Partial<OrganizationSettings>) => {
        setSectionError(null)
        try {
            await update.mutateAsync({ ...payload, revision: query.data.revision })
            toast.success('Support and regional settings saved')
        } catch (error) {
            setSectionError(error instanceof Error ? error.message : 'Unable to save organization settings.')
        }
    }

    const signOutAllTeam = async () => {
        try {
            const result = await signOutTeam.mutateAsync()
            toast.success(`${result.affectedAccounts} team account${result.affectedAccounts === 1 ? '' : 's'} signed out.`)
            setConfirmTeamSignOut(false)
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Unable to sign out team members.')
        }
    }

    const updateCandidateRegistration = async (enabled: boolean) => {
        setRegistrationError(null)
        try {
            await update.mutateAsync({
                candidateRegistrationEnabled: enabled,
                revision: query.data.revision,
            })
            setConfirmRegistrationPause(false)
            toast.success(enabled ? 'Candidate registration resumed.' : 'Candidate registration paused.')
        } catch (error) {
            setRegistrationError(error instanceof Error
                ? error.message
                : 'Unable to update candidate registration.')
        }
    }

    const updateSessionPolicy = async () => {
        setSessionPolicyError(null)
        try {
            await update.mutateAsync({
                staffSessionDurationHours: sessionPolicyValue,
                revision: query.data.revision,
            })
            setSessionPolicy(null)
            toast.success('Staff session policy saved.')
        } catch (error) {
            setSessionPolicyError(error instanceof Error
                ? error.message
                : 'Unable to update staff session policy.')
        }
    }

    const updateAcademicEnforcement = async (enabled: boolean) => {
        setAcademicEnforcementError(null)
        try {
            await update.mutateAsync({
                academicQualificationEnforcementEnabled: enabled,
                revision: query.data.revision,
            })
            setConfirmAcademicEnforcement(false)
            toast.success(enabled
                ? 'Academic qualification enforcement enabled.'
                : 'Academic qualification enforcement disabled.')
        } catch (error) {
            setAcademicEnforcementError(error instanceof Error
                ? error.message
                : 'Unable to update academic qualification enforcement.')
        }
    }

    const setRoleSessionDuration = (
        role: keyof StaffSessionDurationPolicy,
        duration: StaffSessionDurationHours,
    ) => {
        setSessionPolicy({ ...sessionPolicyValue, [role]: duration })
        setSessionPolicyError(null)
    }

    const sessionPolicyChanged = (
        sessionPolicyValue.admin !== savedSessionPolicy.admin
        || sessionPolicyValue.recruiter !== savedSessionPolicy.recruiter
        || sessionPolicyValue.superAdmin !== savedSessionPolicy.superAdmin
    )

    const lastUpdated = query.data.updatedAt
        ? new Intl.DateTimeFormat('en-NG', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: query.data.timeZone,
        }).format(new Date(query.data.updatedAt))
        : null

    return (
        <div className="space-y-6">
            <FeaturedLimitSettings />
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white" aria-labelledby="candidate-access-heading">
                <div className="border-b border-gray-100 p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                        <span aria-hidden="true" className="grid size-10 place-items-center rounded-lg bg-slate-100 text-slate-700"><FiUserPlus /></span>
                        <div>
                            <h2 id="candidate-access-heading" className="text-lg font-semibold text-gray-950">Candidate access</h2>
                            <p className="mt-1 text-sm text-gray-600">Control candidate registration and application requirements.</p>
                        </div>
                    </div>
                </div>
                <div className="divide-y divide-gray-100">
                    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div>
                            <p className={`text-sm font-semibold ${candidateRegistrationEnabled ? 'text-emerald-700' : 'text-amber-700'}`}>
                                {candidateRegistrationEnabled ? 'Registration is open' : 'Registration is paused'}
                            </p>
                            <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600">
                                {candidateRegistrationEnabled
                                    ? 'New candidates can create accounts normally.'
                                    : 'New candidate accounts are blocked. Existing users and staff can still sign in.'}
                            </p>
                            {registrationError ? <p role="alert" className="mt-2 text-sm text-red-700">{registrationError}</p> : null}
                        </div>
                        {candidateRegistrationEnabled ? (
                            <button type="button" onClick={() => setConfirmRegistrationPause(true)} disabled={update.isPending} className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md border border-amber-300 px-4 text-sm font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-60">
                                Pause registration
                            </button>
                        ) : (
                            <button type="button" onClick={() => void updateCandidateRegistration(true)} disabled={update.isPending} className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md bg-[#003B6D] px-4 text-sm font-semibold text-white disabled:opacity-60">
                                {update.isPending ? 'Resuming…' : 'Resume registration'}
                            </button>
                        )}
                    </div>
                    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-semibold text-gray-950">Academic qualification enforcement</h3>
                                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${academicQualificationEnforcementEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                                    {academicQualificationEnforcementEnabled ? 'Enforced' : 'Advisory'}
                                </span>
                            </div>
                            <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600">
                                {academicQualificationEnforcementEnabled
                                    ? 'Candidates below a vacancy’s minimum, or without a recognised qualification, cannot submit an application.'
                                    : 'Candidates receive guidance but may still apply when they do not meet a vacancy’s minimum.'}
                            </p>
                            {academicEnforcementError ? <p role="alert" className="mt-2 text-sm text-red-700">{academicEnforcementError}</p> : null}
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={academicQualificationEnforcementEnabled}
                            aria-label="Academic qualification enforcement"
                            onClick={() => academicQualificationEnforcementEnabled
                                ? void updateAcademicEnforcement(false)
                                : setConfirmAcademicEnforcement(true)}
                            disabled={update.isPending}
                            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2] focus-visible:ring-offset-2 disabled:opacity-60 ${academicQualificationEnforcementEnabled ? 'bg-[#184aa2]' : 'bg-gray-300'}`}
                        >
                            <span className={`absolute top-1 size-5 rounded-full bg-white shadow-sm transition-transform ${academicQualificationEnforcementEnabled ? 'left-6' : 'left-1'}`} />
                        </button>
                    </div>
                </div>
            </section>

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white" aria-labelledby="team-access-heading">
                <div className="border-b border-gray-100 p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                        <span aria-hidden="true" className="grid size-10 place-items-center rounded-lg bg-slate-100 text-slate-700"><FiShield /></span>
                        <div>
                            <h2 id="team-access-heading" className="text-lg font-semibold text-gray-950">Team access</h2>
                            <p className="mt-1 text-sm text-gray-600">Session and security controls for staff accounts.</p>
                        </div>
                    </div>
                </div>
                <div className="divide-y divide-gray-100">
                    <CandidateEmailAccessSettings />
                    <div className="p-5 sm:px-6">
                        <div>
                            <h3 className="font-semibold text-gray-950">Session duration</h3>
                            <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600">Set how long each staff role stays signed in. Organization Managers use the Administrator duration. New durations apply after the person signs in again.</p>
                        </div>
                        <div className="mt-4 grid gap-4 sm:grid-cols-3">
                            {([
                                ['admin', 'Administrators'],
                                ['recruiter', 'Recruiters'],
                                ['superAdmin', 'Super-admins'],
                            ] as const).map(([role, label]) => (
                                <div key={role}>
                                    <label htmlFor={`session-duration-${role}`} className="text-sm font-medium text-gray-800">{label}</label>
                                    <select
                                        id={`session-duration-${role}`}
                                        value={sessionPolicyValue[role]}
                                        onChange={(event) => setRoleSessionDuration(role, Number(event.target.value) as StaffSessionDurationHours)}
                                        className="mt-1.5 w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 focus:border-[#184aa2] focus:outline-none"
                                    >
                                        {SESSION_DURATION_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                                    </select>
                                </div>
                            ))}
                        </div>
                        {sessionPolicyError ? <p role="alert" className="mt-3 text-sm text-red-700">{sessionPolicyError}</p> : null}
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                            <button type="button" onClick={() => void updateSessionPolicy()} disabled={update.isPending || !sessionPolicyChanged} className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#003B6D] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
                                <FiSave aria-hidden="true" />{update.isPending ? 'Saving…' : 'Save session policy'}
                            </button>
                            <p className="text-xs leading-5 text-gray-500">Current sessions keep their existing expiry. Use Sign out team below to enforce a change immediately for Administrators and Recruiters.</p>
                        </div>
                    </div>
                    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div>
                            <h3 className="font-semibold text-gray-950">Suspend an account</h3>
                            <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600">Temporarily block one team member without deleting their account or work.</p>
                        </div>
                        <Link href="/admin-center/team" className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-gray-300 px-4 text-sm font-semibold text-[#003B6D]">
                            Manage team <FiArrowRight aria-hidden="true" />
                        </Link>
                    </div>
                    <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div>
                            <h3 className="font-semibold text-gray-950">Sign out the team</h3>
                            <p className="mt-1 max-w-2xl text-sm leading-6 text-gray-600">End every Administrator, Recruiter and Organization Manager session. Candidate, employer and Super-admin sessions are not affected.</p>
                        </div>
                        <button type="button" onClick={() => setConfirmTeamSignOut(true)} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-red-300 px-4 text-sm font-semibold text-red-700 hover:bg-red-50">
                            <FiLogOut aria-hidden="true" /> Sign out team
                        </button>
                    </div>
                </div>
            </section>

            <section className="rounded-xl border border-gray-200 bg-white p-5 sm:p-6" aria-labelledby="regional-settings-heading">
                <div className="flex items-start gap-3">
                    <span aria-hidden="true" className="grid size-10 place-items-center rounded-lg bg-blue-50 text-[#184aa2]"><FiMail /></span>
                    <div>
                        <h2 id="regional-settings-heading" className="text-lg font-semibold text-gray-950">Support and region</h2>
                        <p className="mt-1 text-sm text-gray-600">Used for customer-facing help links, email assistance, and timestamp display.</p>
                    </div>
                </div>
                <form onSubmit={(event) => {
                    event.preventDefault()
                    void save({ supportEmail: supportEmailValue.trim(), timeZone: timeZoneValue.trim() })
                }} className="mt-5 grid gap-5 sm:grid-cols-2">
                    <div>
                        <label htmlFor="organization-support-email" className="text-sm font-medium text-gray-800">Support email</label>
                        <input id="organization-support-email" required type="email" value={supportEmailValue} onChange={(event) => setSupportEmail(event.target.value)} className="mt-1.5 w-full rounded-md border border-gray-300 px-3 py-2.5 focus:border-[#184aa2] focus:outline-none" />
                        <p className="mt-1 text-xs leading-5 text-gray-500">This does not change the no-reply sender or contact-form delivery mailbox.</p>
                    </div>
                    <div>
                        <label htmlFor="organization-time-zone" className="text-sm font-medium text-gray-800">Time zone</label>
                        <input id="organization-time-zone" required list="organization-time-zones" value={timeZoneValue} onChange={(event) => setTimeZone(event.target.value)} className="mt-1.5 w-full rounded-md border border-gray-300 px-3 py-2.5 focus:border-[#184aa2] focus:outline-none" />
                        <datalist id="organization-time-zones">{TIME_ZONE_SUGGESTIONS.map((zone) => <option key={zone} value={zone} />)}</datalist>
                        <p className="mt-1 text-xs leading-5 text-gray-500">Use an IANA time zone such as Africa/Lagos.</p>
                    </div>
                    {sectionError ? (
                        <p role="alert" className="text-sm text-red-700 sm:col-span-2">
                            {sectionError}
                            <button type="button" onClick={() => void query.refetch()} className="ml-2 font-semibold underline">
                                Refresh settings
                            </button>
                        </p>
                    ) : null}
                    <div className="sm:col-span-2">
                        <button type="submit" disabled={update.isPending} className="inline-flex items-center gap-2 rounded-md bg-[#003B6D] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><FiSave aria-hidden="true" />{update.isPending ? 'Saving…' : 'Save support and region'}</button>
                    </div>
                </form>
            </section>

            <Modal
                isOpen={confirmAcademicEnforcement}
                onClose={() => setConfirmAcademicEnforcement(false)}
                onSubmit={() => void updateAcademicEnforcement(true)}
                title="Enforce academic qualifications?"
                actionLabel={update.isPending ? 'Enabling…' : 'Enable enforcement'}
                disabled={update.isPending}
                size="compact"
                body={(
                    <div className="space-y-3 text-sm leading-6 text-gray-200">
                        <p>New applications to every vacancy with a minimum academic qualification will be checked immediately.</p>
                        <p>Candidates below the minimum, or without a recognised qualification, will need to update their profile before they can apply. Existing applications will not be changed.</p>
                    </div>
                )}
            />

            <Modal
                isOpen={confirmRegistrationPause}
                onClose={() => setConfirmRegistrationPause(false)}
                onSubmit={() => void updateCandidateRegistration(false)}
                title="Pause candidate registration?"
                actionLabel={update.isPending ? 'Pausing…' : 'Pause registration'}
                actionTone="danger"
                disabled={update.isPending}
                size="compact"
                body={(
                    <div className="space-y-3 text-sm leading-6 text-gray-200">
                        <p>New candidates will be unable to create accounts until registration is resumed.</p>
                        <p>Existing candidate accounts, staff access, and staff invitations will continue to work.</p>
                    </div>
                )}
                footer={(
                    <button type="button" disabled={update.isPending} onClick={() => setConfirmRegistrationPause(false)} className="w-full rounded-md border border-gray-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-60">
                        Keep registration open
                    </button>
                )}
            />

            <Modal
                isOpen={confirmTeamSignOut}
                onClose={() => setConfirmTeamSignOut(false)}
                onSubmit={() => void signOutAllTeam()}
                title="Sign out all team members?"
                actionLabel={signOutTeam.isPending ? 'Signing out…' : 'Sign out team'}
                actionTone="danger"
                disabled={signOutTeam.isPending}
                size="compact"
                body={(
                    <div className="space-y-3 text-sm leading-6 text-gray-200">
                        <p>All Administrators and Recruiters will need to sign in again on every device.</p>
                        <p>Candidate and Super-admin sessions will remain active. This does not suspend or delete any account.</p>
                    </div>
                )}
                footer={(
                    <button type="button" disabled={signOutTeam.isPending} onClick={() => setConfirmTeamSignOut(false)} className="w-full rounded-md border border-gray-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-60">
                        Keep sessions active
                    </button>
                )}
            />

            {lastUpdated ? (
                <p className="flex items-center gap-2 text-xs text-gray-500"><FiClock aria-hidden="true" />Last updated {lastUpdated}{query.data.updatedBy?.name ? ` by ${query.data.updatedBy.name}` : ''}.</p>
            ) : null}
        </div>
    )
}

const ExternalOrganizationSettingsPanel = () => {
    const query = useOrganizationSettings()
    if (query.isLoading) return <p role="status">Loading external organization settings…</p>
    if (query.isError || !query.data) return (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
            Unable to load external organization settings.
            <button type="button" onClick={() => void query.refetch()} className="ml-2 font-semibold underline">Try again</button>
        </div>
    )
    return <div className="space-y-6"><CompanyRegistrationSettings /><CompanyJobSettings /></div>
}

const SETTINGS_SECTIONS = [
    { id: 'organization', label: 'Organization' },
    { id: 'external-organizations', label: 'External organizations' },
    { id: 'personal', label: 'Personal' },
] as const
type SettingsSection = typeof SETTINGS_SECTIONS[number]['id']

const AdminSettingsClient = () => {
    const userQuery = useUser()
    const searchParams = useSearchParams()
    const router = useRouter()
    const pathname = usePathname()
    const isSuperAdmin = userQuery.data?.role === 'super-admin'
    const requestedSection = searchParams.get('section')
    const section: SettingsSection = isSuperAdmin && (requestedSection === 'organization' || requestedSection === 'external-organizations')
        ? requestedSection
        : 'personal'

    const setSection = (next: SettingsSection) => {
        const params = new URLSearchParams(searchParams.toString())
        if (next !== 'personal') params.set('section', next)
        else params.delete('section')
        router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false })
    }

    const navigateTabs = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        let next: number
        if (event.key === 'ArrowRight') next = (index + 1) % SETTINGS_SECTIONS.length
        else if (event.key === 'ArrowLeft') next = (index + SETTINGS_SECTIONS.length - 1) % SETTINGS_SECTIONS.length
        else if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = SETTINGS_SECTIONS.length - 1
        else return
        event.preventDefault()
        setSection(SETTINGS_SECTIONS[next].id)
        document.getElementById(`settings-tab-${SETTINGS_SECTIONS[next].id}`)?.focus()
    }

    return (
        <div className="mx-auto max-w-5xl">
            <header>
                <h1 className="text-3xl font-bold tracking-tight text-gray-950">Settings</h1>
                <p className="mt-2 max-w-2xl text-gray-600">{section === 'external-organizations' ? 'Manage registration and workspace access for companies outside MCC.' : 'Manage your staff account, MCC settings and team access.'}</p>
            </header>

            {isSuperAdmin ? (
                <div className="mt-6 flex w-fit max-w-full flex-wrap rounded-lg border border-gray-200 bg-white p-1" role="tablist" aria-label="Settings sections">
                    {SETTINGS_SECTIONS.map((tab, index) => <button key={tab.id} id={`settings-tab-${tab.id}`} type="button" role="tab" aria-controls={`settings-panel-${tab.id}`} aria-selected={section === tab.id} tabIndex={section === tab.id ? 0 : -1} onKeyDown={(event) => navigateTabs(event, index)} onClick={() => setSection(tab.id)} className={`rounded-md px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 ${section === tab.id ? 'bg-[#003B6D] text-white' : 'text-gray-600 hover:bg-gray-50'}`}>{tab.label}</button>)}
                </div>
            ) : null}

            <div className="mt-6" id={`settings-panel-${section}`} role={isSuperAdmin ? 'tabpanel' : undefined} aria-labelledby={isSuperAdmin ? `settings-tab-${section}` : undefined}>
                {section === 'organization' ? <OrganizationSettingsPanel /> : section === 'external-organizations' ? <ExternalOrganizationSettingsPanel /> : <PersonalSettings />}
            </div>
        </div>
    )
}

export default AdminSettingsClient
