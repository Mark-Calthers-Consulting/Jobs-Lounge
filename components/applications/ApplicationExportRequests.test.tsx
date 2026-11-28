import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ApplicationExportRequests from './ApplicationExportRequests'
import type { ApplicationExportHistoryEntry } from '@/types/types'

const mocks = vi.hoisted(() => ({
  role: 'super-admin', query: '', replace: vi.fn(),
  requests: vi.fn(), history: vi.fn(), refetchRequests: vi.fn(), refetchHistory: vi.fn(),
  approve: vi.fn(), reject: vi.fn(), cancel: vi.fn(), download: vi.fn(), save: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(mocks.query),
  usePathname: () => '/admin-center/applications/exports',
  useRouter: () => ({ replace: mocks.replace }),
}))
vi.mock('@/hooks/useUsers', () => ({ useUser: () => ({ data: { _id: 'signed-in-staff', role: mocks.role } }) }))
vi.mock('@/hooks/useApplicationWorkspace', () => ({
  useApplicationExportRequests: (...args: unknown[]) => mocks.requests(...args),
  useApplicationExportHistory: (...args: unknown[]) => mocks.history(...args),
  useApproveApplicationExport: () => ({ isPending: false, mutateAsync: mocks.approve }),
  useRejectApplicationExport: () => ({ isPending: false, mutateAsync: mocks.reject }),
  useCancelApplicationExport: () => ({ isPending: false, mutateAsync: mocks.cancel }),
}))
vi.mock('@/api/applicationWorkspace', () => ({
  downloadComprehensiveExport: (...args: unknown[]) => mocks.download(...args),
  saveDownloadedFile: (...args: unknown[]) => mocks.save(...args),
}))
vi.mock('@/components/PlatformSettingsProvider', () => ({ usePlatformSettings: () => ({ timeZone: 'Africa/Lagos' }) }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/components/Modal', () => ({
  default: ({ isOpen, title, body, onSubmit, actionLabel, actionDisabled }: {
    isOpen: boolean; title: string; body: React.ReactNode; onSubmit: () => void; actionLabel: string; actionDisabled: boolean;
  }) => isOpen ? <div role="dialog" aria-label={title}>{body}<button onClick={onSubmit} disabled={actionDisabled}>{actionLabel}</button></div> : null,
}))

const pagination = { page: 1, limit: 20, total: 1, totalPages: 1, hasPreviousPage: false, hasNextPage: false }
const request = {
  exportId: 'request-id', scope: 'filtered', filters: { jobId: 'vacancy-id' },
  recordCount: 35, status: 'pending', revision: 2,
  requestedAt: '2026-10-08T14:36:05.000Z', pendingExpiresAt: '2026-10-15T14:36:05.000Z',
  downloadCount: 0, downloadsRemaining: 3,
  requester: { _id: 'other-staff', name: 'Nike Junaid', email: 'staff@example.test', role: 'recruiter' },
}
const entry: ApplicationExportHistoryEntry = {
  id: 'event-id', type: 'vacancy-summary', generatedAt: '2026-10-22T08:14:13.000Z',
  staff: { id: 'other-staff', name: 'Praisejah Bako', role: 'recruiter' },
  approval: 'not-required', scope: 'all', recordCount: 80,
}
const requestState = (overrides = {}) => ({
  isLoading: false, isError: false, data: { data: [request], pagination },
  refetch: mocks.refetchRequests, ...overrides,
})
const historyState = (overrides = {}) => ({
  isLoading: false, isFetching: false, isError: false,
  data: { data: [entry], pagination, retentionDays: 365 },
  refetch: mocks.refetchHistory, ...overrides,
})

beforeEach(() => {
  vi.clearAllMocks()
  mocks.role = 'super-admin'
  mocks.query = ''
  mocks.requests.mockReturnValue(requestState())
  mocks.history.mockReturnValue(historyState())
  mocks.approve.mockResolvedValue({})
  mocks.reject.mockResolvedValue({})
  mocks.cancel.mockResolvedValue({})
  mocks.download.mockResolvedValue({ blob: new Blob(['csv']), filename: 'application-records.csv' })
})

describe('exports page views and permissions', () => {
  it('defaults to the approval queue without fetching history', () => {
    render(<ApplicationExportRequests />)
    expect(screen.getByRole('heading', { name: 'Exports', level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Approval requests' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Export history' })).toHaveAttribute('href', '/admin-center/applications/exports?view=history')
    expect(mocks.requests).toHaveBeenCalledWith({ page: 1, limit: 20, status: undefined }, true)
    expect(mocks.history).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument()
  })

  it('shows history for Super-admins and keeps approval filters when switching views', () => {
    mocks.query = 'view=history&status=pending&page=2&historyType=vacancy-summary&historyPage=3'
    render(<ApplicationExportRequests />)
    expect(screen.getByRole('link', { name: 'Export history' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Approval requests' }).getAttribute('href')).toContain('status=pending&page=2')
    expect(screen.getByRole('link', { name: 'Approval requests' }).getAttribute('href')).not.toContain('view=history')
    expect(mocks.requests).toHaveBeenCalledWith({ page: 2, limit: 20, status: 'pending' }, false)
    expect(mocks.history).toHaveBeenCalledWith({ page: 3, limit: 20, type: 'vacancy-summary' })
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
  })

  it.each(['recruiter', 'admin'])('does not expose team history to %s, even with a forged URL', (role) => {
    mocks.role = role
    mocks.query = 'view=history'
    render(<ApplicationExportRequests />)
    expect(screen.queryByRole('navigation', { name: 'Export views' })).not.toBeInTheDocument()
    expect(mocks.history).not.toHaveBeenCalled()
    expect(screen.queryByRole('heading', { name: 'Export history' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Application export requests' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
  })

  it('keeps the existing approval action and revision check', async () => {
    render(<ApplicationExportRequests />)
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Approve export' }))
    await waitFor(() => expect(mocks.approve).toHaveBeenCalledWith({ exportId: 'request-id', expectedRevision: 2 }))
  })

  it('keeps rejection reasons mandatory', async () => {
    render(<ApplicationExportRequests />)
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }))
    const submit = within(screen.getByRole('dialog')).getByRole('button', { name: 'Reject export' })
    expect(submit).toBeDisabled()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Please reduce the export scope.' } })
    fireEvent.click(submit)
    await waitFor(() => expect(mocks.reject).toHaveBeenCalledWith({
      exportId: 'request-id', expectedRevision: 2, reason: 'Please reduce the export scope.',
    }))
  })

  it('still lets a requester download their own approved records', async () => {
    mocks.role = 'recruiter'
    mocks.requests.mockReturnValue(requestState({ data: {
      data: [{ ...request, status: 'approved', requester: { ...request.requester, _id: 'signed-in-staff' }, downloadExpiresAt: '2026-10-09T16:00:00.000Z' }], pagination,
    } }))
    render(<ApplicationExportRequests />)
    fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }))
    await waitFor(() => expect(mocks.download).toHaveBeenCalledWith('request-id'))
    expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({ filename: 'application-records.csv' }))
    expect(mocks.refetchRequests).toHaveBeenCalled()
  })
})

describe('CSV export history', () => {
  beforeEach(() => { mocks.query = 'view=history' })

  it('shows staff, scope, rows and organization-local time in desktop and mobile layouts', () => {
    render(<ApplicationExportRequests />)
    const table = within(screen.getByRole('table'))
    expect(table.getByText('Praisejah Bako')).toBeInTheDocument()
    expect(table.getByText('Not required')).toBeInTheDocument()
    expect(table.getByText('All vacancy statuses')).toBeInTheDocument()
    expect(table.getByText('80')).toBeInTheDocument()
    expect(table.getByText(/09:14:13/)).toBeInTheDocument()
    expect(screen.getByText(/Times shown in Africa\/Lagos/)).toBeInTheDocument()
    expect(screen.getByText(/Audit history retained for 365 days/)).toBeInTheDocument()
    const cards = within(screen.getByRole('list', { name: 'CSV export history' }))
    expect(cards.getByText('Praisejah Bako')).toBeInTheDocument()
    expect(cards.getByText('80')).toBeInTheDocument()
    expect(screen.getByText(/not proof it was saved to a device/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Download CSV' })).not.toBeInTheDocument()
  })

  it('distinguishes approved requests and direct Super-admin exports', () => {
    mocks.history.mockReturnValue(historyState({ data: {
      data: [
        { ...entry, type: 'comprehensive', approval: 'approved-request', scope: 'selected' },
        { ...entry, id: 'direct', type: 'comprehensive', approval: 'super-admin-direct' },
        { ...entry, id: 'analytics', type: 'recruitment-analytics', scope: 'aggregate' },
      ], pagination, retentionDays: 365,
    } }))
    render(<ApplicationExportRequests />)
    const table = within(screen.getByRole('table'))
    expect(table.getByText('Approved request')).toBeInTheDocument()
    expect(table.getByText('Super admin direct')).toBeInTheDocument()
    expect(table.getByText('Selected applications')).toBeInTheDocument()
    expect(table.getByText('Recruitment analytics')).toBeInTheDocument()
    expect(table.getByText('Aggregate report')).toBeInTheDocument()
  })

  it('filters history and resets its pagination without resetting approval filters', () => {
    mocks.query = 'view=history&historyPage=3&page=2&status=pending'
    render(<ApplicationExportRequests />)
    const select = screen.getByRole('combobox', { name: 'Export type' })
    select.focus()
    expect(select).toHaveFocus()
    fireEvent.change(select, { target: { value: 'vacancy-summary' } })
    const url = mocks.replace.mock.calls[0][0]
    expect(url).toContain('historyType=vacancy-summary')
    expect(url).not.toContain('historyPage=')
    expect(url).toContain('page=2')
    expect(url).toContain('status=pending')
    expect(mocks.replace.mock.calls[0][1]).toEqual({ scroll: false })
  })

  it('paginates recorded events independently of approval requests', () => {
    mocks.history.mockReturnValue(historyState({ data: {
      data: [entry], pagination: { ...pagination, total: 25, totalPages: 2, hasNextPage: true }, retentionDays: 365,
    } }))
    render(<ApplicationExportRequests />)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(mocks.replace).toHaveBeenCalledWith('/admin-center/applications/exports?view=history&historyPage=2', { scroll: false })
  })

  it('shows a skeleton while loading and disables refresh during the request', () => {
    mocks.history.mockReturnValue(historyState({ isLoading: true, isFetching: true, data: undefined }))
    render(<ApplicationExportRequests />)
    expect(screen.getByRole('status', { name: 'Loading export history' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Refreshing…' })).toBeDisabled()
    expect(screen.queryByText('No recorded exports')).not.toBeInTheDocument()
  })

  it('provides an error and retry without hiding navigation back to requests', () => {
    mocks.history.mockReturnValue(historyState({ isError: true, data: undefined }))
    render(<ApplicationExportRequests />)
    expect(screen.getByRole('alert')).toHaveTextContent('Export history could not be loaded.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(mocks.refetchHistory).toHaveBeenCalledOnce()
    expect(screen.getByRole('link', { name: 'Approval requests' })).toBeInTheDocument()
  })

  it('shows an empty filtered history with an option to clear the type', () => {
    mocks.query = 'view=history&historyType=comprehensive'
    mocks.history.mockReturnValue(historyState({ data: {
      data: [], pagination: { ...pagination, total: 0, totalPages: 0 }, retentionDays: 365,
    } }))
    render(<ApplicationExportRequests />)
    expect(screen.getByText('No exports of this type')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show all exports' }))
    expect(mocks.replace).toHaveBeenCalledWith('/admin-center/applications/exports?view=history', { scroll: false })
  })

  it('keeps older events with deleted staff or missing counts readable', () => {
    mocks.history.mockReturnValue(historyState({ data: {
      data: [{ ...entry, staff: { id: null, name: null, role: null }, scope: null, recordCount: null }],
      pagination, retentionDays: null,
    } }))
    render(<ApplicationExportRequests />)
    const table = within(screen.getByRole('table'))
    expect(table.getByText('Staff account unavailable')).toBeInTheDocument()
    expect(table.getByText('Scope not recorded')).toBeInTheDocument()
    expect(table.getByText('Not recorded')).toBeInTheDocument()
    expect(screen.queryByText(/Audit history retained/)).not.toBeInTheDocument()
  })

  it('refreshes export history on demand', () => {
    render(<ApplicationExportRequests />)
    fireEvent.click(screen.getByRole('button', { name: 'Refresh history' }))
    expect(mocks.refetchHistory).toHaveBeenCalledOnce()
  })
})
