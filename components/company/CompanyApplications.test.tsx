import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyApplications from './CompanyApplications'
import { ApiError } from '@/api/errors'
const api = vi.hoisted(() => ({ companyApplications: vi.fn(), companyApplicationCounts: vi.fn(), companyApplicationVacancies: vi.fn(),
  updateCompanyApplications: vi.fn(), updateCompanyApplication: vi.fn(), addCompanyApplicationNote: vi.fn(), push: vi.fn(), query: '' }))
vi.mock('@/api/companyApplications', () => api)
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: api.push }), useSearchParams: () => new URLSearchParams(api.query) }))
vi.mock('@/hooks/useUsers', () => ({ useUser: () => ({ data: { _id: 'owner-one', role: 'employer' } }) }))
const row = { applicationId: 'app-one', jobId: 'job-one', title: 'Operations manager', location: 'Lagos', name: 'Amina Bello',
  status: 'pending', priority: false, workflowVersion: 3, createdAt: '2026-12-30T10:00:00Z', updatedAt: '2026-12-30T10:00:00Z', highestEducation: 'HND', postNyscExperience: 2 }
const page = { data: [row], timeZone: 'Africa/Lagos', pageInfo: { nextCursor: null, hasNextPage: false } }
const mount = (org = 'org-one', oversight = false) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={client}><CompanyApplications organizationId={org} oversight={oversight} /></QueryClientProvider>)
}
describe('company applicant directory', () => {
  it('oversight supports filtering and detail links without selection or bulk mutations', async () => {
    mount('org-one', true)
    expect(await screen.findByRole('link', { name: 'Amina Bello' })).toHaveAttribute('href', expect.stringContaining('/admin-center/organizations/org-one/applications/app-one'))
    expect(api.companyApplications).toHaveBeenCalledWith('org-one', expect.anything(), true)
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Move selected applications to')).not.toBeInTheDocument()
    expect(api.updateCompanyApplications).not.toHaveBeenCalled()
  })
  beforeEach(() => {
    vi.resetAllMocks(); api.query = ''
    api.companyApplications.mockResolvedValue(page)
    api.companyApplicationCounts.mockResolvedValue({ total: 1, byStatus: { pending: 1, reviewed: 0, shortlisted: 0, hired: 0, rejected: 0 } })
    api.companyApplicationVacancies.mockResolvedValue({ jobs: [{ _id: 'job-one', title: 'Operations manager', location: 'Lagos' }], hasNextPage: false })
    api.updateCompanyApplications.mockResolvedValue({ updated: 1 })
  })
  it('uses organization-specific routes and exposes stages without candidate, export or mail tools', async () => {
    mount()
    const profile = await screen.findByRole('link', { name: 'Amina Bello' })
    expect(profile).toHaveAttribute('href', expect.stringContaining('/company/org-one/applications/app-one?returnTo='))
    expect(screen.getByRole('button', { name: 'Awaiting review (1)' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'All (1)' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('link', { name: /candidate profile|Emails|Export/i })).not.toBeInTheDocument()
    expect(api.companyApplications).toHaveBeenCalledWith('org-one', expect.objectContaining({ limit: 20 }), false)
  })
  it('applies name, vacancy and date edits together and retains them while switching stages', async () => {
    api.query = 'jobId=job-one&search=Amina'
    mount()
    await screen.findByRole('link', { name: 'Amina Bello' })
    fireEvent.change(screen.getByLabelText('Search name or email'), { target: { value: 'Tunde' } })
    expect(api.push).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Applied from'), { target: { value: '2026-12-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }))
    expect(api.push).toHaveBeenCalledWith(expect.stringContaining('search=Tunde&jobId=job-one&appliedFrom=2026-12-01'))
    fireEvent.click(screen.getByRole('button', { name: 'Hired (0)' }))
    expect(api.push).toHaveBeenLastCalledWith('/company/org-one/applications?search=Amina&jobId=job-one&status=hired')
  })
  it('uses returned cursors and clears page selections during pagination', async () => {
    api.companyApplications.mockImplementation((_org, filters) => Promise.resolve(filters.cursor
      ? { ...page, data: [{ ...row, applicationId: 'app-two', name: 'Tunde Ade' }] }
      : { ...page, pageInfo: { hasNextPage: true, nextCursor: 'cursor-two' } }))
    mount()
    fireEvent.click(await screen.findByLabelText('Select Amina Bello'))
    expect(screen.getByRole('status')).toHaveTextContent('1 selected on this page')
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByRole('link', { name: 'Tunde Ade' })
    expect(api.companyApplications).toHaveBeenCalledWith('org-one', expect.objectContaining({ cursor: 'cursor-two' }), false)
    expect(screen.getByRole('status')).toHaveTextContent('Applications to this company only')
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    await screen.findByRole('link', { name: 'Amina Bello' })
  })
  it('freezes selected workflow versions for bulk confirmation', async () => {
    mount()
    fireEvent.click(await screen.findByLabelText('Select Amina Bello'))
    fireEvent.change(screen.getByLabelText('Move selected applications to'), { target: { value: 'shortlisted' } })
    expect(api.updateCompanyApplications).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Confirm stage change' }))
    await waitFor(() => expect(api.updateCompanyApplications).toHaveBeenCalledWith('org-one', { status: 'shortlisted', applications: [{ applicationId: 'app-one', workflowVersion: 3 }] }))
    expect(await screen.findByText('1 application updated. Candidates were not notified.')).toBeInTheDocument()
  })
  it('shows an actionable empty state without implying that drafts accept applications', async () => {
    api.companyApplications.mockResolvedValue({ ...page, data: [] })
    mount()
    expect(await screen.findByRole('heading', { name: 'No applications yet' })).toBeInTheDocument()
    expect(screen.getByText(/candidates apply to published vacancies/)).toBeInTheDocument()
  })
  it('hides cached application data when authorization fails', async () => {
    api.companyApplications.mockRejectedValue(new ApiError({ status: 'error', code: 'WORKSPACE_NOT_FOUND', message: 'Company workspace not found' }, 404))
    mount()
    expect(await screen.findByRole('alert')).toHaveTextContent('Company workspace not found')
    expect(screen.queryByRole('link', { name: 'Amina Bello' })).not.toBeInTheDocument()
  })
})
