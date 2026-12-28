import { apiPath } from './base'
import { csrfFetch, clearCsrfToken } from './csrf'
import { readApiResponse } from './errors'
import type { ApiSuccess, AuthUser, RegisterPayload } from '@/types/types'
import type {
  CompanyBootstrap,
  CompanyDetails,
  CompanyOrganization,
  CompanyRequest,
  OrganizationFilters,
  OrganizationMutation,
  OrganizationMutationResult,
  OrganizationPage,
} from '@/types/organizations'

const request = async <T>(path: string, body?: unknown): Promise<T> => {
  const options: RequestInit = {
    credentials: 'include',
    cache: 'no-store',
    ...(body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {}),
  }
  const response = body
    ? await csrfFetch(apiPath(path), options)
    : await fetch(apiPath(path), options)
  return (await readApiResponse<ApiSuccess<T>>(response, 'Unable to complete the company request'))
    .data
}
const query = (filters: OrganizationFilters) =>
  new URLSearchParams(
    Object.entries(filters)
      .filter(([, value]) => value !== '' && value !== undefined)
      .map(([key, value]) => [key, String(value)]),
  ).toString()
export const registerEmployer = async (body: RegisterPayload) => {
  const user = await request<AuthUser>('/auth/register-employer', body)
  clearCsrfToken()
  return user
}
export const companyBootstrap = () => request<CompanyBootstrap>('/company/bootstrap')
export const companyRequests = (filters: OrganizationFilters) =>
  request<OrganizationPage<CompanyRequest>>(`/company/requests?${query(filters)}`)
export const companyRequest = (id: string) =>
  request<CompanyRequest>(`/company/requests/${encodeURIComponent(id)}`)
export const companyDetails = (id: string) =>
  request<CompanyOrganization>(`/company/organizations/${encodeURIComponent(id)}`)
export const submitCompany = (body: {
  company: Omit<CompanyDetails, 'contactEmail'>
  previousAttempt?: string
  mutationId: string
}) => request<OrganizationMutationResult>('/company/requests', body)
export const withdrawCompany = ({ id, ...body }: OrganizationMutation & { id: string }) =>
  request<OrganizationMutationResult>(`/company/requests/${encodeURIComponent(id)}/withdraw`, body)
export const organizationList = <T = CompanyRequest | CompanyOrganization>(
  tab: 'requests' | 'companies',
  filters: OrganizationFilters,
) => request<OrganizationPage<T>>(`/admin/organizations/${tab}?${query(filters)}`)
export const organizationDetail = (tab: 'requests' | 'companies', id: string) =>
  request<CompanyRequest | CompanyOrganization>(
    `/admin/organizations/${tab}/${encodeURIComponent(id)}`,
  )
export const organizationAction = ({
  tab,
  id,
  action,
  ...body
}: OrganizationMutation & {
  tab: 'requests' | 'companies'
  id: string
  action: 'approve' | 'reject' | 'suspend' | 'reactivate' | 'notes'
}) =>
  request<OrganizationMutationResult>(
    `/admin/organizations/${tab}/${encodeURIComponent(id)}/${action}`,
    body,
  )
