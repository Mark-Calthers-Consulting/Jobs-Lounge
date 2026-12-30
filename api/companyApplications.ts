import type { ApplicationStatus } from '@/constants/enums'
import type { AcademicAssessment, ApiSuccess, ApplicationStageTotals, ApplicationWorkspaceSort } from '@/types/types'
import { apiPath } from './base'
import { csrfFetch } from './csrf'
import { readApiResponse } from './errors'

export type CompanyCandidateInfo = {
  name?: string; email?: string; telephone?: string; highestEducation?: string
  nyscStatus?: string; yearCompletedNysc?: number; postNyscExperience?: number; profileCompleted?: boolean
}
export type CompanyApplication = {
  applicationId: string; jobId: string; title?: string; location?: string
  name?: string; email?: string; highestEducation?: string; postNyscExperience?: number
  candidateSnapshot?: CompanyCandidateInfo | null
  status: ApplicationStatus; priority: boolean; workflowVersion: number
  createdAt: string; updatedAt: string; hiredOn?: string; academicAssessment?: AcademicAssessment
  note?: string; cvSource?: 'uploaded' | 'external' | null; externalCvLink?: string | null; coverLetterLink?: string | null
  uploadedCv?: { filename: string; mimeType: string; bytes: number }
}
export type CompanyApplicationFilters = {
  search?: string; jobId?: string; status?: ApplicationStatus; priority?: string
  appliedFrom?: string; appliedTo?: string; education?: string; experienceMin?: string; experienceMax?: string
  sort?: ApplicationWorkspaceSort; cursor?: string; limit?: number
}
export type CompanyApplicationPage = { data: CompanyApplication[]; timeZone: string; pageInfo: { hasNextPage: boolean; nextCursor: string | null } }
export type CompanyApplicationDetail = {
  application: CompanyApplication
  job: { _id: string; title: string; location: string; status: string; deletedAt?: string }
  timeZone: string
}
export type CompanyApplicationActivity = {
  _id: string; type: string; previousStatus?: ApplicationStatus; newStatus?: ApplicationStatus
  previousPriority?: boolean; newPriority?: boolean; previousHiredOn?: string; newHiredOn?: string
  note?: string; createdAt: string
}
const base = (organizationId: string, oversight = false) => `${oversight ? '/admin/organizations/companies' : '/company/organizations'}/${encodeURIComponent(organizationId)}/applications`
const params = (filters: Record<string, unknown>) => new URLSearchParams(
  Object.entries(filters).filter(([, value]) => value !== undefined && value !== '').map(([key, value]) => [key, String(value)]),
)
const request = async <T>(path: string, method = 'GET', body?: unknown): Promise<T> => {
  const options: RequestInit = { method, credentials: 'include', cache: 'no-store',
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }
  const response = method === 'GET' ? await fetch(apiPath(path), options) : await csrfFetch(apiPath(path), options)
  return (await readApiResponse<ApiSuccess<T>>(response, 'Unable to complete this application action')).data
}
export const companyApplications = (org: string, filters: CompanyApplicationFilters = {}, oversight = false) =>
  request<CompanyApplicationPage>(`${base(org, oversight)}?${params(filters)}`)
export const companyApplicationCounts = (org: string, filters: CompanyApplicationFilters = {}, oversight = false) => {
  const { status: _status, cursor: _cursor, limit: _limit, sort: _sort, ...summary } = filters
  void _status; void _cursor; void _limit; void _sort
  return request<{ total: number; byStatus: ApplicationStageTotals }>(`${base(org, oversight)}/counts?${params(summary)}`)
}
export const companyApplicationVacancies = (org: string, filters: { search?: string; page?: number; selectedJobId?: string } = {}, oversight = false) =>
  request<{ jobs: CompanyApplicationDetail['job'][]; hasNextPage: boolean; selected?: CompanyApplicationDetail['job'] }>(`${base(org, oversight)}/vacancies?${params(filters)}`)
export const companyApplication = (org: string, id: string, oversight = false) => request<CompanyApplicationDetail>(`${base(org, oversight)}/${encodeURIComponent(id)}`)
export const companyApplicationActivity = (org: string, id: string, before?: string, oversight = false) =>
  request<{ data: CompanyApplicationActivity[]; pageInfo: CompanyApplicationPage['pageInfo'] }>(`${base(org, oversight)}/${encodeURIComponent(id)}/activity?${params({ before })}`)
export type CompanyWorkflowChange = { status?: ApplicationStatus; priority?: boolean; hiredOn?: string }
export const updateCompanyApplication = (org: string, id: string, body: CompanyWorkflowChange & { expectedVersion: number }) =>
  request<CompanyApplication>(`${base(org)}/${encodeURIComponent(id)}`, 'PATCH', body)
export const updateCompanyApplications = (org: string, body: CompanyWorkflowChange & { applications: { applicationId: string; workflowVersion: number }[] }) =>
  request<{ updated: number }>(`${base(org)}/bulk`, 'POST', body)
export const addCompanyApplicationNote = (org: string, id: string, note: string) =>
  request<CompanyApplicationActivity>(`${base(org)}/${encodeURIComponent(id)}/notes`, 'POST', { note })
export const companySubmittedCvUrl = (org: string, id: string, oversight = false) => apiPath(`${base(org, oversight)}/${encodeURIComponent(id)}/cv`)
