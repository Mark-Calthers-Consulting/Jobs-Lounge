import { apiPath } from './base'
import { csrfFetch } from './csrf'
import { readApiResponse } from './errors'
import type { ApiSuccess, Job } from '@/types/types'
export type CompanyJob = Job & { revision: number; deletedAt?: string; organization: string }
export type CompanyJobPage = {
  organization: { _id: string; name: string }
  jobs: CompanyJob[]; total: number; page: number; limit: number; totalPages: number
  counts: { drafts: number; archived: number; open?: number; closed?: number }
}
const request = async <T>(path: string, method = 'GET', body?: unknown): Promise<T> => {
  const options: RequestInit = { method, credentials: 'include', cache: 'no-store',
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }
  const response = method === 'GET' ? await fetch(apiPath(path), options) : await csrfFetch(apiPath(path), options)
  return (await readApiResponse<ApiSuccess<T>>(response, 'Unable to complete this vacancy action')).data
}
const base = (organization: string, oversight = false) =>
  `${oversight ? '/admin/organizations/companies' : '/company/organizations'}/${encodeURIComponent(organization)}/jobs`
export const companyJobs = (organization: string, filters: Record<string, string | number> = {}, oversight = false) =>
  request<CompanyJobPage>(`${base(organization, oversight)}?${new URLSearchParams(Object.entries(filters).map(([key, value]) => [key, String(value)]))}`)
export const companyJob = (organization: string, id: string, oversight = false) =>
  request<CompanyJob>(`${base(organization, oversight)}/${encodeURIComponent(id)}`)
export const saveCompanyJob = (organization: string, body: unknown, id?: string) =>
  request<{ jobIds: string[]; replayed: boolean }>(`${base(organization)}${id ? `/${encodeURIComponent(id)}` : ''}`, id ? 'PATCH' : 'POST', body)
export type CompanyJobAction = 'archive' | 'restore' | 'publish' | 'close' | 'reopen'
export const companyJobLifecycle = (organization: string, id: string, action: CompanyJobAction, body: unknown) =>
  request<{ jobIds: string[]; replayed: boolean }>(`${base(organization)}/${encodeURIComponent(id)}/${action}`, 'POST', body)
