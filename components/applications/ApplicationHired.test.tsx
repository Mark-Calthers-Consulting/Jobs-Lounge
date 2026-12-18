import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApplicationStatus } from '@/constants/enums'
import ApplicationDetailPanel from './ApplicationDetailPanel'
import { hireDateToday } from './HireDateField'

const state = vi.hoisted(() => ({
  status: 'shortlisted' as ApplicationStatus,
  hiredOn: undefined as string | undefined,
  update: vi.fn(),
  success: vi.fn(),
}))
vi.mock('sonner', () => ({ toast: { success: state.success, error: vi.fn() } }))
vi.mock('@/hooks/useApplicationWorkspace', () => ({
  useApplicationDetail: () => ({ isLoading: false, isError: false, data: {
    application: { _id: 'application-id', status: state.status, hiredOn: state.hiredOn, workflowVersion: 4, createdAt: '2026-10-20T12:00:00Z' },
    candidate: { _id: 'candidate-id', name: 'Amina Chukwu', email: 'amina@example.test' },
    duplicateSignal: { possibleDuplicate: false, matchFields: [] },
  } }),
  useApplicationActivity: () => ({ data: { pages: [] }, hasNextPage: false }),
  useUpdateApplicationWorkflow: () => ({ isPending: false, mutateAsync: state.update }),
  useAddApplicationNote: () => ({ isPending: false, mutateAsync: vi.fn() }),
}))
vi.mock('@/components/PlatformSettingsProvider', () => ({ usePlatformSettings: () => ({ timeZone: 'Africa/Lagos' }) }))

beforeEach(() => {
  state.status = 'shortlisted'
  state.hiredOn = undefined
  state.update.mockReset().mockResolvedValue({ workflowVersion: 5 })
  state.success.mockReset()
})

describe('recording a hire', () => {
  it('requires confirmation, defaults to today and submits the actual historical date', async () => {
    render(<ApplicationDetailPanel applicationId="application-id" />)
    fireEvent.change(screen.getByLabelText('Hiring stage'), { target: { value: 'hired' } })
    expect(state.update).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Record hire' })).toBeInTheDocument()
    expect(screen.getByLabelText('Actual hire date')).toHaveValue(hireDateToday('Africa/Lagos'))
    fireEvent.change(screen.getByLabelText('Actual hire date'), { target: { value: '2026-11-12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save hire' }))
    await waitFor(() => expect(state.update).toHaveBeenCalledWith({ applicationId: 'application-id', status: 'hired', hiredOn: '2026-11-12', expectedVersion: 4, undo: false }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('supports cancelling or clearing a date without changing the application', () => {
    render(<ApplicationDetailPanel applicationId="application-id" />)
    fireEvent.change(screen.getByLabelText('Hiring stage'), { target: { value: 'hired' } })
    fireEvent.change(screen.getByLabelText('Actual hire date'), { target: { value: '' } })
    expect(screen.getByRole('button', { name: 'Save hire' })).toBeDisabled()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(state.update).not.toHaveBeenCalled()
  })

  it('retains the chosen date and displays validation errors inside the dialog', async () => {
    state.update.mockRejectedValue(new Error('The hire date cannot be before the application was submitted.'))
    render(<ApplicationDetailPanel applicationId="application-id" />)
    fireEvent.change(screen.getByLabelText('Hiring stage'), { target: { value: 'hired' } })
    fireEvent.change(screen.getByLabelText('Actual hire date'), { target: { value: '2026-09-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save hire' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('before the application was submitted')
    expect(screen.getByLabelText('Actual hire date')).toHaveValue('2026-09-01')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('allows correcting the date of an existing hire', async () => {
    state.status = 'hired'; state.hiredOn = '2026-11-12'
    render(<ApplicationDetailPanel applicationId="application-id" />)
    expect(screen.getByText(/Hired 12 Nov 2026/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Edit hire date' }))
    expect(screen.getByRole('dialog', { name: 'Update hire date' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Actual hire date'), { target: { value: '2026-11-13' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save hire' }))
    await waitFor(() => expect(state.update).toHaveBeenCalledWith(expect.objectContaining({ hiredOn: '2026-11-13', status: 'hired' })))
  })

  it('Undo restores the original hire date using the returned workflow version', async () => {
    state.status = 'hired'; state.hiredOn = '2026-11-12'
    render(<ApplicationDetailPanel applicationId="application-id" />)
    fireEvent.change(screen.getByLabelText('Hiring stage'), { target: { value: 'reviewed' } })
    await waitFor(() => expect(state.success).toHaveBeenCalled())
    state.success.mock.calls[0][1].action.onClick()
    await waitFor(() => expect(state.update).toHaveBeenLastCalledWith({ applicationId: 'application-id', expectedVersion: 5, status: 'hired', hiredOn: '2026-11-12', undo: true }))
  })
})
