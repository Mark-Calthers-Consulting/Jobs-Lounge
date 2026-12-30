import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyJobDirectory from './CompanyJobDirectory'
const api = vi.hoisted(() => ({ companyJobs: vi.fn(), companyJob: vi.fn(), companyJobLifecycle: vi.fn() }))
vi.mock('@/api/companyJobs', () => api)
vi.mock('@/hooks/useUsers', () => ({ useUser: () => ({ data: { _id: 'owner' } }) }))
vi.mock('@/components/JobDetailContent', () => ({ default: () => <p>Private job content</p> }))
const row = { _id: 'job-one', title: 'Operations manager', location: 'Lagos', jobType: 'Full-time', level: 'Mid', status: 'Draft', revision: 3 }
const mount = (oversight = false, publishingEnabled = false) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><CompanyJobDirectory organizationId="org-one" oversight={oversight} publishingEnabled={publishingEnabled} /></QueryClientProvider>)
describe('company job directory', () => {
  it('publishes a draft only after confirmation when recruitment is available', async () => {
    mount(false, true)
    fireEvent.click(await screen.findByRole('button', { name: 'Publish Operations manager' }))
    expect(api.companyJobLifecycle).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toHaveTextContent('become public and accept applications')
    fireEvent.click(screen.getByRole('button', { name: 'Confirm change' }))
    await waitFor(() => expect(api.companyJobLifecycle).toHaveBeenCalledWith('org-one', 'job-one', 'publish', { revision: 3, mutationId: expect.any(String) }))
  })
  it('shows lifecycle filters and disables publishing while recruitment is paused', async () => {
    mount()
    expect(await screen.findByRole('button', { name: 'Publish Operations manager' })).toBeDisabled()
    for (const name of ['Open (0)', 'Closed (0)', 'All unarchived']) expect(screen.getByRole('option', { name })).toBeInTheDocument()
  })
  beforeEach(() => {
    vi.clearAllMocks()
    api.companyJobs.mockResolvedValue({ organization: { _id: 'org-one', name: 'Company One' }, jobs: [row], total: 1, totalPages: 1, page: 1, counts: { drafts: 1, archived: 0 } })
    api.companyJob.mockResolvedValue(row)
    api.companyJobLifecycle.mockResolvedValue({ jobIds: [row._id] })
  })
  it('switches accessible layouts and keeps search, sorting and company context', async () => {
    mount()
    expect(await screen.findByRole('heading', { name: 'Operations manager' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Grid' }))
    expect(screen.getByRole('button', { name: 'Grid' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('article').parentElement).toHaveClass('xl:grid-cols-3')
    fireEvent.change(screen.getByLabelText('Search vacancies'), { target: { value: 'Finance' } })
    fireEvent.change(screen.getByLabelText('Sort'), { target: { value: 'oldest' } })
    await waitFor(() => expect(api.companyJobs).toHaveBeenLastCalledWith('org-one', expect.objectContaining({ search: 'Finance', sort: 'oldest', page: 1 }), false))
    expect(screen.getByRole('link', { name: 'Create job' })).toHaveAttribute('href', '/company/org-one/jobs/create')
    expect(await screen.findByRole('link', { name: 'Applicants for Operations manager' })).toHaveAttribute('href', '/company/org-one/applications?jobId=job-one')
  })
  it('oversight never exposes create, edit or archive controls', async () => {
    mount(true)
    await screen.findByRole('heading', { name: 'Operations manager' })
    expect(screen.queryByRole('link', { name: 'Create job' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Edit/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Archive/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Applicants/ })).not.toBeInTheDocument()
    expect(api.companyJobs).toHaveBeenCalledWith('org-one', expect.anything(), true)
  })
  it('archive confirmation sends the displayed revision and an idempotent mutation identifier', async () => {
    mount()
    fireEvent.click(await screen.findByRole('button', { name: 'Archive Operations manager' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm change' }))
    await waitFor(() => expect(api.companyJobLifecycle).toHaveBeenCalledWith('org-one', 'job-one', 'archive', { revision: 3, mutationId: expect.any(String) }))
  })
})
