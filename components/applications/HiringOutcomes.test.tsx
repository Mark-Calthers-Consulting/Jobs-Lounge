import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import HiringOutcomes from './HiringOutcomes'
import HireDateField, { displayHireDate, hireDateToday } from './HireDateField'
import { recruitmentReport } from '@/test/fixtures/recruitmentReport'

vi.mock('@/components/PlatformSettingsProvider', () => ({ usePlatformSettings: () => ({ timeZone: 'Africa/Lagos' }) }))

describe('hire outcomes and dates', () => {
  it('separates applications, people and vacancies and labels the rate as a snapshot', () => {
    render(<HiringOutcomes snapshot={{ hires: 4, people: 3, vacancies: 2, applicationHireRate: 10 }} />)
    const section = screen.getByRole('region', { name: 'Hiring outcomes' })
    expect(within(section).getByText('Hired applications')).toBeInTheDocument()
    expect(within(section).getByText('4')).toBeInTheDocument()
    expect(within(section).getByText('3')).toBeInTheDocument()
    expect(within(section).getByText('10%')).toBeInTheDocument()
    fireEvent.focus(screen.getByRole('button', { name: 'About Application hire rate' }))
    expect(screen.getByRole('tooltip')).toHaveTextContent('all retained applications')
    expect(screen.getByRole('link', { name: 'View hired applications →' })).toHaveAttribute('href', '/admin-center/applications/inbox?status=hired')
  })

  it('uses the chosen comparison for actual-date hires rather than applications received', () => {
    render(<HiringOutcomes period={recruitmentReport().recruitment.hiring} />)
    const section = screen.getByRole('region', { name: 'Hiring outcomes for selected period' })
    expect(section).toHaveTextContent('actual hire date')
    expect(within(section).getAllByText('1 in comparison period')).toHaveLength(3)
    expect(within(section).queryByText('Application hire rate')).not.toBeInTheDocument()
  })

  it('shows a useful empty state without inventing a rate', () => {
    render(<HiringOutcomes snapshot={{ hires: 0, people: 0, vacancies: 0, applicationHireRate: null }} />)
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.getByText(/No hires recorded yet/)).toBeInTheDocument()
  })

  it('labels the date input, limits it to organization today and preserves calendar dates', () => {
    const change = vi.fn()
    render(<HireDateField value="2026-11-12" onChange={change} bulk />)
    const field = screen.getByLabelText('Actual hire date')
    expect(field).toHaveAttribute('type', 'date')
    expect(field).toHaveAttribute('max', hireDateToday('Africa/Lagos'))
    expect(field).toHaveAccessibleDescription(/Candidates are not notified/)
    expect(screen.getByText(/Applications already marked Hired keep their existing date/)).toBeInTheDocument()
    fireEvent.change(field, { target: { value: '2026-11-13' } })
    expect(change).toHaveBeenCalledWith('2026-11-13')
    expect(displayHireDate('2026-11-12')).toBe('12 Nov 2026')
    field.focus()
    expect(field).toHaveFocus()
  })
})
