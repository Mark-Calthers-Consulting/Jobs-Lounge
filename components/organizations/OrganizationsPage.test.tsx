import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import OrganizationsPage from './OrganizationsPage'
const api = vi.hoisted(() => ({
  organizationList: vi.fn(),
  organizationDetail: vi.fn(),
  organizationAction: vi.fn(),
}))
vi.mock('@/api/organizations', () => api)
vi.mock('@/hooks/useUsers', () => ({
  useUser: () => ({ data: { _id: 'manager', role: 'organization-manager' } }),
}))
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))
const request = {
  _id: 'company-request',
  revision: 2,
  status: 'pending',
  createdAt: '2026-12-28T10:00:00Z',
  requester: { _id: 'owner', name: 'Amina Adekoya' },
  details: {
    legalName: 'Adekoya Foods Limited',
    cacNumber: 'RC1234567',
    industry: 'Food manufacturing',
    address: 'Ikeja, Lagos',
    description: 'A Nigerian food manufacturing business.',
    contactName: 'Amina Adekoya',
    contactEmail: 'amina@example.test',
    contactPhone: '+2348012345678',
  },
  history: [],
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
      <OrganizationsPage />
    </QueryClientProvider>,
  )
describe('MCC Organizations review', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.organizationList.mockResolvedValue({ items: [request], total: 1, page: 1, limit: 10 })
    api.organizationDetail.mockResolvedValue(request)
    api.organizationAction.mockResolvedValue({
      requestId: request._id,
      organizationId: 'approved-company',
    })
  })
  it('reviews frozen company details and sends only the revision and mutation identifier on approval', async () => {
    mount()
    fireEvent.click(
      await screen.findByRole('button', { name: `View ${request.details.legalName}` }),
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Approve company' }))
    const dialog = screen.getByRole('dialog', { name: 'Approve company access?' })
    expect(within(dialog).getByText(request.details.legalName)).toBeInTheDocument()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm decision' }))
    await waitFor(() => expect(api.organizationAction).toHaveBeenCalled())
    expect(api.organizationAction.mock.calls[0][0]).toEqual({
      tab: 'requests',
      id: request._id,
      action: 'approve',
      revision: 2,
      mutationId: expect.any(String),
    })
    expect(api.organizationAction.mock.calls[0][0]).not.toHaveProperty('name')
  })
  it('requires a company-visible rejection reason, separate from private review notes', async () => {
    mount()
    fireEvent.click(
      await screen.findByRole('button', { name: `View ${request.details.legalName}` }),
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Reject request' }))
    const dialog = screen.getByRole('dialog', { name: 'Reject company request?' })
    expect(within(dialog).getByRole('button', { name: 'Confirm decision' })).toBeDisabled()
    fireEvent.change(within(dialog).getByLabelText('Reason (required)'), {
      target: { value: 'Please correct the company address' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirm decision' }))
    await waitFor(() => expect(api.organizationAction).toHaveBeenCalled())
    expect(api.organizationAction.mock.calls[0][0]).toMatchObject({
      action: 'reject',
      reason: 'Please correct the company address',
    })
    expect(api.organizationAction.mock.calls[0][0]).not.toHaveProperty('note')
  })
})
