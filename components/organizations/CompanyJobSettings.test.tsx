import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyJobSettings from './CompanyJobSettings'
const state = vi.hoisted(() => ({ workspaces: true, recruitment: false, mutate: vi.fn(), reset: vi.fn() }))
vi.mock('@/hooks/useSettings', () => ({
  useOrganizationSettings: () => ({ data: { companyJobsEnabled: state.workspaces, publicCompanyRecruitmentEnabled: state.recruitment, revision: 7 } }),
  useUpdateOrganizationSettings: () => ({ mutate: state.mutate, reset: state.reset }),
}))
describe('company recruitment availability settings', () => {
  beforeEach(() => { vi.clearAllMocks(); state.workspaces = true; state.recruitment = false })
  it('requires confirmation and sends the independent public switch with the displayed revision', () => {
    render(<CompanyJobSettings />)
    expect(screen.getByRole('switch', { name: 'Public company recruitment' })).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(screen.getByRole('switch', { name: 'Public company recruitment' }))
    expect(state.mutate).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toHaveTextContent('Existing Open vacancies resume automatically')
    fireEvent.click(screen.getByRole('button', { name: 'Confirm change' }))
    expect(state.mutate).toHaveBeenCalledWith({ publicCompanyRecruitmentEnabled: true, revision: 7 }, expect.anything())
  })
  it('cannot enable public recruitment while workspaces are disabled', () => {
    state.workspaces = false
    render(<CompanyJobSettings />)
    expect(screen.getByRole('switch', { name: 'Public company recruitment' })).toBeDisabled()
  })
  it('explains suspension of public visibility and retention of records when pausing workspaces', () => {
    state.recruitment = true
    render(<CompanyJobSettings />)
    fireEvent.click(screen.getByRole('switch', { name: 'Pause company job workspaces' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Company vacancies become hidden and stop accepting applications')
    expect(screen.getByRole('dialog')).toHaveTextContent('No job statuses are rewritten')
  })
})
