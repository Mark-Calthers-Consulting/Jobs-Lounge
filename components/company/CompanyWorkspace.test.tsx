import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyWorkspace from './CompanyWorkspace'
const api = vi.hoisted(() => ({ companyBootstrap: vi.fn(), companyDetails: vi.fn(), companyJob: vi.fn(), saveCompanyJob: vi.fn(), push: vi.fn() }))
vi.mock('@/api/organizations', () => api)
vi.mock('@/api/companyJobs', () => api)
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: api.push }) }))
vi.mock('@/hooks/useUsers', () => ({ useUser: () => ({ data: { _id: 'owner', role: 'user' } }) }))
vi.mock('@/components/CreateJobForm', () => ({ default: ({ companyWorkspace }: { companyWorkspace: { company: { name: string } } }) => <p>Draft form for {companyWorkspace.company.name}</p> }))
vi.mock('./CompanyJobDirectory', () => ({ default: () => <p>Company draft directory</p> }))
const details = { legalName: 'Company One', website: 'https://example.test', industry: 'Technology', address: 'Lagos', description: 'Our company', contactName: 'Amina', contactEmail: 'owner@example.test', contactPhone: '+2348012345678' }
const mount = (mode: 'overview' | 'create' = 'overview') => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><CompanyWorkspace organizationId="org-one" mode={mode} /></QueryClientProvider>)
describe('company workspace access', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.companyBootstrap.mockResolvedValue({ jobsEnabled: true, organizations: [{ _id: 'org-one', status: 'active', details }] })
    api.companyDetails.mockResolvedValue({ _id: 'org-one', status: 'active', details })
  })
  it('shows only scoped workspace navigation and private draft guidance', async () => {
    mount()
    expect(await screen.findByRole('heading', { name: 'Company overview' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Jobs' })).toHaveAttribute('href', '/company/org-one/jobs')
    expect(screen.getByText(/Public company recruitment is paused/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Applicants' })).toHaveAttribute('href', '/company/org-one/applications')
    expect(screen.queryByRole('link', { name: /Emails|Analytics|Candidates/ })).not.toBeInTheDocument()
  })
  it('blocked workspaces never fetch company documents or render job controls', async () => {
    api.companyBootstrap.mockResolvedValue({ jobsEnabled: false, organizations: [{ _id: 'org-one', status: 'active', details }] })
    mount()
    expect(await screen.findByRole('heading', { name: 'Workspace unavailable' })).toBeInTheDocument()
    expect(api.companyDetails).not.toHaveBeenCalled()
    expect(screen.queryByText('Company draft directory')).not.toBeInTheDocument()
  })
  it('draft creation uses the approved company identity', async () => {
    mount('create')
    expect(await screen.findByText('Draft form for Company One')).toBeInTheDocument()
  })
})
