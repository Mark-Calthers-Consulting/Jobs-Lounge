import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { Job } from '@/types/types'
import PublicVacancyCard from './PublicVacancyCard'

const job = {
  _id: 'vacancy-1',
  title: 'Business Developer',
  company: { name: 'Mark Calthers Consulting Limited' },
  description: 'Support our clients and develop new business opportunities.',
  location: 'Lagos',
  jobType: 'Full-time',
  level: 'Mid',
  status: 'Open',
} as Job

describe('public vacancy cards', () => {
  it('gives featured jobs the soft blue card, top badge and decorative waves', () => {
    const { container } = render(<PublicVacancyCard job={{ ...job, activeFlags: ['featured'] }} />)
    const card = screen.getByRole('article')
    expect(card).toHaveClass('border-blue-100', 'bg-blue-50', 'rounded-xl', 'p-5', 'shadow-sm')
    expect(screen.getByText('Featured')).toHaveClass('rounded-full', 'bg-[#184aa2]')
    expect(screen.getByText('Featured').parentElement).toContainElement(screen.getByText(job.company.name))
    expect(container.querySelector('svg[viewBox="0 0 400 300"]')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('svg[viewBox="0 0 400 300"]')).toHaveAttribute('focusable', 'false')
    expect(screen.getByRole('link', { name: `View ${job.title} at ${job.company.name}` }))
      .toHaveAttribute('href', '/vacancies/vacancy-1')
    expect(screen.getByRole('link')).toHaveClass('bg-[#003B6D]', 'focus-visible:outline-2')
  })

  it('keeps regular cards white and uses the same card geometry without featured decoration', () => {
    const { container } = render(<PublicVacancyCard job={job} />)
    expect(screen.getByRole('article')).toHaveClass('border-gray-200', 'bg-white', 'rounded-xl', 'p-5', 'shadow-sm')
    expect(screen.queryByText('Featured')).not.toBeInTheDocument()
    expect(container.querySelector('svg[viewBox="0 0 400 300"]')).not.toBeInTheDocument()
    expect(screen.getByText(job.description)).toBeInTheDocument()
  })

  it.each([
    { ...job, status: 'Closed', activeFlags: ['featured'] },
    { ...job, archivedAt: '2026-12-01', activeFlags: ['featured'] },
    { ...job, flags: [{ type: 'featured', expiresAt: '2000-01-01' }], activeFlags: ['featured'] },
    { ...job, activeFlags: ['unsupported'] },
  ])('does not style inactive or unsupported flags as featured', (inactive) => {
    const { container } = render(<PublicVacancyCard job={inactive as Job} />)
    expect(screen.getByRole('article')).toHaveClass('bg-white')
    expect(screen.queryByText('Featured')).not.toBeInTheDocument()
    expect(container.querySelector('svg[viewBox="0 0 400 300"]')).not.toBeInTheDocument()
  })

  it('preserves grouped location summaries and the representative vacancy destination', () => {
    render(<PublicVacancyCard job={{
      ...job,
      activeFlags: ['featured'],
      locationOptions: [
        { jobId: 'vacancy-1', location: 'Lagos' },
        { jobId: 'vacancy-2', location: 'Abuja' },
        { jobId: 'vacancy-3', location: 'Ibadan' },
      ],
    }} />)
    expect(screen.getByText('Abuja, Ibadan and 1 more')).toBeInTheDocument()
    expect(screen.getByText('3 locations available')).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAttribute('href', '/vacancies/vacancy-1')
  })
})
