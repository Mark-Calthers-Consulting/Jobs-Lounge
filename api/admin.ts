import { apiPath } from './base'
import type {
    AdminCandidateDetail,
    AdminJobListFilters,
    AdminJobUploaderOption,
    AdminJobsResponse,
    ApiSuccess,
    CandidateApplication,
    CandidateDeletionResult,
    CandidateFilterOptions,
    CandidateEmailDispatchPayload,
    CandidateEmailHistoryItem,
    CandidateEmailRecipientFilters,
    CandidateEmailRecipientsResponse,
    CandidateListFilters,
    CandidateSummary,
    CreateStaffPayload,
    DashboardStats,
    Job,
    PaginatedResponse,
    StaffMember,
    TeamEmailDispatchPayload,
    TeamEmailDispatchResult,
    TeamEmailCancellationResult,
    TeamEmailHistoryItem,
    TeamEmailRecipient,
    TeamEmailRecipientFilters,
    User,
} from '@/types/types'
import { readApiResponse } from './errors'
import { csrfFetch } from './csrf'
import type { JobFormType } from '@/schemas/jobSchema'
import type { JobStatus } from '@/constants/enums'

export const fetchAdminDashboard = async (): Promise<DashboardStats> => {
    const res = await fetch(apiPath('/admin/dashboard'),
        {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
        }
    )
    const dashboard = await readApiResponse<ApiSuccess<DashboardStats>>(
        res,
        'Failed to fetch dashboard data',
    )
    return dashboard.data 
}

const pageQuery = (page = 1, limit = 20) => new URLSearchParams({
    page: String(page),
    limit: String(limit),
})

export const fetchAdminJobs = async (
    filters: AdminJobListFilters = {},
): Promise<AdminJobsResponse> => {
    const params = new URLSearchParams()
    Object.entries({ page: 1, limit: 20, view: 'all', sort: 'newest', ...filters })
        .forEach(([key, value]) => {
            if (value !== undefined && value !== '') params.set(key, String(value))
        })
    const res = await fetch(`${apiPath('/admin/jobs')}?${params}`,
        {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
        }
    )
    return readApiResponse<AdminJobsResponse>(res, 'Failed to fetch vacancies')
}

export const fetchAdminJobUploaders = async (): Promise<AdminJobUploaderOption[]> => {
    const res = await fetch(apiPath('/admin/jobs/uploaders'), {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
    })
    const response = await readApiResponse<ApiSuccess<AdminJobUploaderOption[]>>(
        res,
        'Failed to fetch job uploaders',
    )
    return response.data
}

export const fetchAllUsers = async (page = 1, limit = 20): Promise<PaginatedResponse<User>> => {
    const res = await fetch(`${apiPath('/admin/getAllUsers')}?${pageQuery(page, limit)}`,
        {
            method: 'GET',
            credentials: 'include'
        }
    )
    return readApiResponse<PaginatedResponse<User>>(res, 'Failed to fetch users')
}

export type TeamFilters = {
    page?: number
    limit?: number
    search?: string
    role?: 'admin' | 'recruiter' | 'organization-manager' | 'super-admin' | ''
    setupStatus?: 'active' | 'invited' | 'suspended' | ''
}

export const fetchTeamMembers = async (
    filters: TeamFilters = {},
): Promise<PaginatedResponse<StaffMember>> => {
    const params = new URLSearchParams()
    Object.entries({ page: 1, limit: 20, ...filters }).forEach(([key, value]) => {
        if (value !== undefined && value !== '') params.set(key, String(value))
    })
    const res = await fetch(`${apiPath('/admin/team')}?${params}`,
        {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
        }
    )
    return readApiResponse<PaginatedResponse<StaffMember>>(res, 'Failed to fetch team')
}

export const createStaffMember = async (
    payload: CreateStaffPayload,
): Promise<StaffMember> => {
    const res = await csrfFetch(apiPath('/admin/team'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    })
    const result = await readApiResponse<ApiSuccess<StaffMember>>(
        res,
        'Unable to create staff account',
    )
    return result.data
}

export const updateStaffRole = async ({
    userId,
    role,
}: {
    userId: string
    role: 'admin' | 'recruiter' | 'organization-manager'
}): Promise<StaffMember> => {
    const res = await csrfFetch(apiPath(`/admin/team/${encodeURIComponent(userId)}/role`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
    })
    const result = await readApiResponse<ApiSuccess<StaffMember>>(
        res,
        'Unable to update staff role',
    )
    return result.data
}

export const resendStaffInvitation = async (userId: string): Promise<void> => {
    const res = await csrfFetch(
        apiPath(`/admin/team/${encodeURIComponent(userId)}/invitation/resend`),
        { method: 'POST' },
    )
    await readApiResponse<ApiSuccess<null>>(res, 'Unable to resend staff invitation')
}

export const updateStaffOrganizationAccess = async ({ userId, ...payload }: {
    userId: string
    enabled: boolean
    revision: number
}): Promise<StaffMember> => {
    const res = await csrfFetch(apiPath(`/admin/team/${encodeURIComponent(userId)}/organization-access`), {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    })
    const result = await readApiResponse<ApiSuccess<StaffMember>>(res, 'Unable to update organization management access')
    return result.data
}

export const cancelStaffInvitation = async (userId: string): Promise<void> => {
    const res = await csrfFetch(
        apiPath(`/admin/team/${encodeURIComponent(userId)}`),
        { method: 'DELETE' },
    )
    await readApiResponse<ApiSuccess<{ userId: string; invitationCancelled: true }>>(
        res,
        'Unable to cancel staff invitation',
    )
}

export const updateStaffSuspension = async ({
    userId,
    suspended,
}: {
    userId: string
    suspended: boolean
}): Promise<StaffMember> => {
    const res = await csrfFetch(apiPath(`/admin/team/${encodeURIComponent(userId)}/suspension`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ suspended }),
    })
    const result = await readApiResponse<ApiSuccess<StaffMember>>(
        res,
        suspended ? 'Unable to suspend staff account' : 'Unable to restore staff account',
    )
    return result.data
}

export const signOutAllTeamMembers = async (): Promise<{ affectedAccounts: number }> => {
    const res = await csrfFetch(apiPath('/admin/team/sign-out-all'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
    })
    const result = await readApiResponse<ApiSuccess<{ affectedAccounts: number }>>(
        res,
        'Unable to sign out team members',
    )
    return result.data
}

export const fetchTeamEmailRecipients = async (
    filters: TeamEmailRecipientFilters,
): Promise<PaginatedResponse<TeamEmailRecipient>> => {
    const params = new URLSearchParams()
    Object.entries({ page: 1, limit: 20, ...filters }).forEach(([key, value]) => {
        if (value !== undefined && value !== '') params.set(key, String(value))
    })
    const res = await fetch(`${apiPath('/admin/team-emails/recipients')}?${params}`, {
        credentials: 'include',
        cache: 'no-store',
    })
    return readApiResponse<PaginatedResponse<TeamEmailRecipient>>(
        res,
        'Unable to load eligible recipients',
    )
}

export const fetchTeamEmailHistory = async (
    page = 1,
    limit = 20,
): Promise<PaginatedResponse<TeamEmailHistoryItem>> => {
    const res = await fetch(`${apiPath('/admin/team-emails/history')}?${pageQuery(page, limit)}`, {
        credentials: 'include',
        cache: 'no-store',
    })
    return readApiResponse<PaginatedResponse<TeamEmailHistoryItem>>(
        res,
        'Unable to load team email history',
    )
}

export const queueTeamEmail = async (
    payload: TeamEmailDispatchPayload,
): Promise<TeamEmailDispatchResult> => {
    const res = await csrfFetch(apiPath('/admin/team-emails'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    })
    const result = await readApiResponse<ApiSuccess<TeamEmailDispatchResult>>(
        res,
        'Unable to queue team emails',
    )
    return result.data
}

export const cancelScheduledTeamEmail = async (
    dispatchId: string,
): Promise<TeamEmailCancellationResult> => {
    const res = await csrfFetch(
        apiPath(`/admin/team-emails/${encodeURIComponent(dispatchId)}/cancel`),
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
        },
    )
    const result = await readApiResponse<ApiSuccess<TeamEmailCancellationResult>>(
        res,
        'Unable to cancel scheduled emails',
    )
    return result.data
}

export const fetchCandidateEmailRecipients = async (
    filters: CandidateEmailRecipientFilters,
): Promise<CandidateEmailRecipientsResponse> => {
    const params = new URLSearchParams()
    Object.entries({ page: 1, limit: 20, ...filters }).forEach(([key, value]) => {
        if (value !== undefined && value !== '') params.set(key, String(value))
    })
    const response = await fetch(`${apiPath('/admin/candidate-emails/recipients')}?${params}`, {
        credentials: 'include',
        cache: 'no-store',
    })
    return readApiResponse<CandidateEmailRecipientsResponse>(
        response,
        'Unable to load candidate recipients',
    )
}

export const fetchCandidateEmailHistory = async (
    page = 1,
    limit = 20,
): Promise<PaginatedResponse<CandidateEmailHistoryItem>> => {
    const response = await fetch(`${apiPath('/admin/candidate-emails/history')}?${pageQuery(page, limit)}`, {
        credentials: 'include',
        cache: 'no-store',
    })
    return readApiResponse<PaginatedResponse<CandidateEmailHistoryItem>>(
        response,
        'Unable to load candidate email history',
    )
}

export const queueCandidateEmail = async (
    payload: CandidateEmailDispatchPayload,
): Promise<TeamEmailDispatchResult> => {
    const response = await csrfFetch(apiPath('/admin/candidate-emails'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    })
    const result = await readApiResponse<ApiSuccess<TeamEmailDispatchResult>>(
        response,
        'Unable to queue candidate emails',
    )
    return result.data
}

export const fetchJobCandidates = async (
    filters: CandidateListFilters = {},
): Promise<PaginatedResponse<CandidateSummary>> => {
    const params = new URLSearchParams()
    Object.entries({ page: 1, limit: 20, ...filters }).forEach(([key, value]) => {
        if (value !== undefined && value !== '') params.set(key, String(value))
    })
    const res = await fetch(`${apiPath('/admin/candidates')}?${params}`,
        {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
        }
    )
    return readApiResponse<PaginatedResponse<CandidateSummary>>(res, 'Failed to fetch candidates')
}

export const fetchCandidateFilterOptions = async (
    jobSearch?: string,
    selectedJobId?: string,
    view: CandidateListFilters['view'] = 'candidates',
): Promise<CandidateFilterOptions> => {
    const params = new URLSearchParams()
    if (view === 'registered') params.set('view', view)
    if (jobSearch) params.set('jobSearch', jobSearch)
    if (selectedJobId) params.set('selectedJobId', selectedJobId)
    const suffix = params.size ? `?${params}` : ''
    const res = await fetch(apiPath(`/admin/candidates/filter-options${suffix}`), {
        credentials: 'include',
        cache: 'no-store',
    })
    const result = await readApiResponse<ApiSuccess<CandidateFilterOptions>>(
        res,
        'Unable to load candidate filters',
    )
    return result.data
}

export const fetchAdminCandidate = async (
    candidateId: string,
): Promise<AdminCandidateDetail> => {
    const res = await fetch(apiPath(`/admin/candidates/${encodeURIComponent(candidateId)}`), {
        credentials: 'include',
        cache: 'no-store',
    })
    const result = await readApiResponse<ApiSuccess<AdminCandidateDetail>>(
        res,
        'Unable to load candidate',
    )
    return result.data
}

export const fetchCandidateApplications = async (
    candidateId: string,
    page = 1,
    limit = 10,
    status?: string,
): Promise<PaginatedResponse<CandidateApplication>> => {
    const params = pageQuery(page, limit)
    if (status) params.set('status', status)
    const res = await fetch(
        `${apiPath(`/admin/candidates/${encodeURIComponent(candidateId)}/applications`)}?${params}`,
        { credentials: 'include', cache: 'no-store' },
    )
    return readApiResponse<PaginatedResponse<CandidateApplication>>(
        res,
        'Unable to load candidate applications',
    )
}

export const deleteCandidateAccount = async ({
    candidateId,
    confirmationEmail,
}: {
    candidateId: string
    confirmationEmail: string
}): Promise<CandidateDeletionResult> => {
    const res = await csrfFetch(
        apiPath(`/admin/candidates/${encodeURIComponent(candidateId)}`),
        {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirmationEmail }),
        },
    )
    const result = await readApiResponse<ApiSuccess<CandidateDeletionResult>>(
        res,
        'Unable to delete candidate account',
    )
    return result.data
}

export const fetchAdminJob = async (jobId: string): Promise<Job> => {
    const res = await fetch(apiPath(`/jobs/admin/${encodeURIComponent(jobId)}`), {
        credentials: 'include',
        cache: 'no-store',
    })
    const result = await readApiResponse<ApiSuccess<Job>>(res, 'Unable to load job')
    return result.data
}

export const updateAdminJob = async ({
    jobId,
    data,
}: {
    jobId: string
    data: JobFormType
}): Promise<Job> => {
    const res = await csrfFetch(apiPath(`/jobs/${encodeURIComponent(jobId)}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            ...data,
            applyLink: data.applyLink ?? null,
            deadline: data.deadline ?? null,
            minimumAcademicQualification: data.minimumAcademicQualification ?? null,
        }),
    })
    const result = await readApiResponse<ApiSuccess<Job>>(res, 'Unable to update job')
    return result.data
}

export const updateAdminJobStatus = async ({
    jobId,
    status,
}: {
    jobId: string
    status: JobStatus
}): Promise<Job> => {
    const res = await csrfFetch(apiPath(`/jobs/${encodeURIComponent(jobId)}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
    })
    const result = await readApiResponse<ApiSuccess<Job>>(res, 'Unable to update job status')
    return result.data
}

export const deleteAdminJob = async (jobId: string): Promise<{ jobId: string; deletedAt: string }> => {
    const res = await csrfFetch(apiPath(`/jobs/${encodeURIComponent(jobId)}`), {
        method: 'DELETE',
    })
    const result = await readApiResponse<ApiSuccess<{ jobId: string; deletedAt: string }>>(
        res,
        'Unable to archive job',
    )
    return result.data
}

export type PermanentJobDeletionResult = {
    jobId: string
    deletedApplications: number
    deletedApplicationActivities: number
    deletedSavedJobs: number
    deletedEmailRecords: number
    deletedExportRequests: number
}

export const permanentlyDeleteAdminJob = async ({
    jobId,
    confirmationTitle,
}: {
    jobId: string
    confirmationTitle: string
}): Promise<PermanentJobDeletionResult> => {
    const res = await csrfFetch(apiPath(`/jobs/${encodeURIComponent(jobId)}/permanent`), {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmationTitle }),
    })
    const result = await readApiResponse<ApiSuccess<PermanentJobDeletionResult>>(
        res,
        'Unable to permanently delete vacancy',
    )
    return result.data
}

export const restoreAdminJob = async (jobId: string): Promise<Job> => {
    const res = await csrfFetch(apiPath(`/jobs/${encodeURIComponent(jobId)}/restore`), {
        method: 'POST',
    })
    const result = await readApiResponse<ApiSuccess<Job>>(res, 'Unable to restore job')
    return result.data
}
