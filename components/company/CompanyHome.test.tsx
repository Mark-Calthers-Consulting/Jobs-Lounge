import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyHome from './CompanyHome'
import type { CompanyBootstrap, CompanyRequest } from '@/types/organizations'
const api = vi.hoisted(() => ({
  companyBootstrap: vi.fn(),
  companyDetails: vi.fn(),
  companyRequest: vi.fn(),
  companyRequests: vi.fn(),
  withdrawCompany: vi.fn(),
  requestEmailVerification: vi.fn(),
}))
vi.mock('@/api/organizations', () => api)
vi.mock('@/api/auth', () => ({ requestEmailVerification: api.requestEmailVerification }))
vi.mock('@/hooks/useUsers', () => ({
  useUser: () => ({
    data: {
      _id: 'owner',
      name: 'Amina Adekoya',
      role: 'user',
      email: 'amina@example.test',
      telephone: '+2348012345678',
    },
  }),
}))
const details = {
  legalName: 'Adekoya Foods Limited',
  cacNumber: 'RC1234567',
  industry: 'Food manufacturing',
  address: 'Ikeja, Lagos',
  description: 'A Nigerian food manufacturing business.',
  contactName: 'Amina Adekoya',
  contactPhone: '+2348012345678',
  contactEmail: 'amina@example.test',
  authorizedRepresentative: true,
}
const pending: CompanyRequest = {
  _id: 'request',
  details,
  status: 'pending',
  revision: 0,
  createdAt: '2026-12-28T10:00:00Z',
}
const mount = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
        })
      }
    >
      <CompanyHome />
    </QueryClientProvider>,
  )
const bootstrap = (changes: Partial<CompanyBootstrap> = {}) =>
  api.companyBootstrap.mockResolvedValue({
    registrationEnabled: true,
    emailVerified: true,
    contactEmail: details.contactEmail,
    organizations: [],
    pendingRequest: null,
    ...changes,
  })
describe('company home', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    bootstrap()
    api.companyRequests.mockResolvedValue({ items: [], total: 0, page: 1, limit: 5 })
  })
  it('requires email verification before offering the company form', async () => {
    bootstrap({ emailVerified: false })
    api.requestEmailVerification.mockResolvedValue('Verification link sent')
    mount()
    expect(
      await screen.findByRole('heading', { name: 'Verify your email first' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Complete company request' }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Send verification link' }))
    await waitFor(() =>
      expect(api.requestEmailVerification).toHaveBeenCalledWith({ area: 'company' }),
    )
  })
  it('keeps pending requests immutable and offers withdrawal, not editing', async () => {
    bootstrap({ pendingRequest: pending })
    mount()
    expect(
      await screen.findByRole('heading', { name: /Adekoya Foods Limited · Pending review/ }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Withdraw request' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit request' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Complete company request' }),
    ).not.toBeInTheDocument()
  })
  it('shows approved companies as read-only and preserves access explanations during suspension', async () => {
    const organization = {
      _id: 'organization',
      details,
      status: 'suspended',
      statusReason: 'Please clarify company details',
      kind: 'external',
      access: 'free-pilot',
      revision: 1,
      createdAt: pending.createdAt,
      history: [],
    }
    bootstrap({ organizations: [organization as CompanyBootstrap['organizations'][number]] })
    api.companyDetails.mockResolvedValue(organization)
    mount()
    expect(
      await screen.findByText(/Access suspended\. Please clarify company details/),
    ).toBeInTheDocument()
    expect(screen.getByText(/Your separate candidate account is unaffected/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Post a job' })).not.toBeInTheDocument()
  })
  it('disabling registration leaves existing request status available', async () => {
    bootstrap({ registrationEnabled: false, pendingRequest: pending })
    mount()
    expect(await screen.findByText(/New company requests are currently paused/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'View submitted details' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Request company access' })).not.toBeInTheDocument()
  })
})
