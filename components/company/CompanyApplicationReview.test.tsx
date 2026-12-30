import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyApplicationReview from './CompanyApplicationReview'
const api = vi.hoisted(() => ({ companyApplication: vi.fn(), companyApplicationActivity: vi.fn(), companySubmittedCvUrl: vi.fn(),
  updateCompanyApplications: vi.fn(), updateCompanyApplication: vi.fn(), addCompanyApplicationNote: vi.fn(), query: '' }))
vi.mock('@/api/companyApplications', () => api)
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(api.query) }))
vi.mock('@/hooks/useUsers', () => ({ useUser: () => ({ data: { _id: 'owner-one', role: 'employer' } }) }))
const application = { applicationId: 'app-one', jobId: 'job-one', status: 'pending', priority: false, workflowVersion: 4,
  createdAt: '2026-12-01T10:00:00Z', cvSource: 'external', externalCvLink: 'https://example.test/submitted-cv',
  candidateSnapshot: { name: 'Amina Bello', email: 'amina@example.test', highestEducation: 'HND', postNyscExperience: 2, profileCompleted: true } }
const detail = { application, job: { _id: 'job-one', title: 'Operations manager', location: 'Lagos' }, timeZone: 'Africa/Lagos' }
const mount = (oversight = false) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><CompanyApplicationReview organizationId="org-one" applicationId="app-one" oversight={oversight} /></QueryClientProvider>)
describe('company application review', () => {
  it('oversight uses a separate read-only endpoint and never renders workflow or note controls', async () => {
    mount(true)
    await screen.findByRole('heading', { name: 'Amina Bello' })
    expect(api.companyApplication).toHaveBeenCalledWith('org-one', 'app-one', true)
    expect(screen.queryByLabelText('Move application to')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Review note')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /priority|Add note|Edit hire/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Back to applicants/ })).toHaveAttribute('href', '/admin-center/organizations/org-one/applications')
    expect(api.updateCompanyApplication).not.toHaveBeenCalled()
  })
  beforeEach(() => {
    vi.resetAllMocks(); api.query = ''
    api.companyApplication.mockResolvedValue(detail)
    api.companyApplicationActivity.mockResolvedValue({ data: [], pageInfo: { hasNextPage: false, nextCursor: null } })
    api.companySubmittedCvUrl.mockReturnValue('/api/backend/company/organizations/org-one/applications/app-one/cv')
    api.updateCompanyApplication.mockResolvedValue({ ...application, workflowVersion: 5 })
    api.addCompanyApplicationNote.mockResolvedValue({ _id: 'note-one' })
  })
  it('uses recorded external CVs, warns about access and never links to current profiles or current CVs', async () => {
    mount()
    expect(await screen.findByRole('heading', { name: 'Amina Bello' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open external CV link' })).toHaveAttribute('href', 'https://example.test/submitted-cv')
    expect(screen.getByText(/External link access is not checked automatically/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /profile|current CV|email candidate/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Back to applicants/ })).toHaveAttribute('href', '/company/org-one/applications')
  })
  it('labels uploaded documents, retains filenames and uses only the authenticated application endpoint', async () => {
    api.companyApplication.mockResolvedValue({ ...detail, application: { ...application, cvSource: 'uploaded', externalCvLink: null,
      uploadedCv: { filename: 'Amina original CV.pdf', bytes: 256000, mimeType: 'application/pdf' } } })
    mount()
    expect(await screen.findByRole('link', { name: 'Open uploaded CV' })).toHaveAttribute('href', '/api/backend/company/organizations/org-one/applications/app-one/cv')
    expect(screen.getByText(/Amina original CV.pdf/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Open external CV link' })).not.toBeInTheDocument()
  })
  it('does not render unsafe links or fill missing information from a live candidate profile', async () => {
    api.companyApplication.mockResolvedValue({ ...detail, application: { ...application, candidateSnapshot: null, externalCvLink: 'javascript:alert(1)' } })
    mount()
    await screen.findByRole('heading', { name: 'Unnamed candidate' })
    expect(screen.queryByRole('link', { name: /Open.*CV/ })).not.toBeInTheDocument()
    expect(screen.getByText('No accessible submitted CV recorded.')).toBeInTheDocument()
    expect(screen.getAllByText('Not provided').length).toBeGreaterThan(0)
  })
  it('requires confirmation and an actual date when recording a hire', async () => {
    mount()
    await screen.findByRole('heading', { name: 'Amina Bello' })
    fireEvent.change(screen.getByLabelText('Move application to'), { target: { value: 'hired' } })
    expect(api.updateCompanyApplication).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Actual hire date'), { target: { value: '2026-12-20' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save hire' }))
    await waitFor(() => expect(api.updateCompanyApplication).toHaveBeenCalledWith('org-one', 'app-one', { status: 'hired', expectedVersion: 4, hiredOn: '2026-12-20' }))
  })
  it('adds private notes in the selected company without a mail action', async () => {
    mount()
    await screen.findByRole('heading', { name: 'Amina Bello' })
    expect(screen.getByRole('button', { name: 'Add note' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Review note'), { target: { value: '  Interview scheduled  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add note' }))
    await waitFor(() => expect(api.addCompanyApplicationNote).toHaveBeenCalledWith('org-one', 'app-one', 'Interview scheduled'))
    expect(await screen.findByText('Private note added.')).toBeInTheDocument()
  })
  it('returns keyboard focus to the stage control after editing and dismissing a hire dialog', async () => {
    mount()
    await screen.findByRole('heading', { name: 'Amina Bello' })
    const stage = screen.getByLabelText('Move application to')
    stage.focus()
    fireEvent.change(stage, { target: { value: 'hired' } })
    fireEvent.change(screen.getByLabelText('Actual hire date'), { target: { value: '2026-12-20' } })
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(stage).toHaveFocus()
  })
  it('keeps safe return filters and rejects a forged external return destination', async () => {
    api.query = 'returnTo=https%3A%2F%2Fevil.example'
    mount()
    await screen.findByRole('heading', { name: 'Amina Bello' })
    expect(screen.getByRole('link', { name: /Back to applicants/ })).toHaveAttribute('href', '/company/org-one/applications')
  })
})
