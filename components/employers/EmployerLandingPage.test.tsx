import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { metadata } from '@/app/(public)/employers/page'

import EmployerLandingPage, { employerFaqs } from './EmployerLandingPage'

vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}))

vi.mock('@/components/Footer', () => ({
  default: () => <footer><a href="/privacy">Privacy policy</a><a href="/terms">Terms of service</a></footer>,
}))

describe('employer landing page', () => {
  it('has its own employer navigation and a single main region with the skip-link target', () => {
    render(<EmployerLandingPage />)

    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
    expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Great hires\..*Stronger teams\./)
    const navigation = screen.getByRole('navigation', { name: 'Employer navigation' })
    expect(within(navigation).getByRole('link', { name: 'For employers' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Jobs Lounge home' })).toHaveAttribute('href', '/')
  })

  it('keeps employer enquiries separate from staff login and does not pretend company signup is open', () => {
    const { container } = render(<EmployerLandingPage />)

    screen.getAllByRole('link', { name: /Post (your first|a) job/ }).forEach((link) => {
      expect(link).toHaveAttribute('href', '/contact')
    })
    expect(screen.getByRole('link', { name: 'Team log in' })).toHaveAttribute('href', '/admin-center/login')
    expect(screen.getByText(/Company workspaces are coming/)).toBeInTheDocument()
    expect(screen.getByText(/Employer plans and pricing have not been published yet/)).toBeInTheDocument()
    expect(container.querySelector('form')).not.toBeInTheDocument()
    expect(container.querySelector('a[href="/admin-center/jobs/create"]')).not.toBeInTheDocument()
    expect(container.querySelector('a[href="/auth"]')).not.toBeInTheDocument()
  })

  it('uses decorative artwork and non-interactive, explicitly illustrative hiring previews', () => {
    const { container } = render(<EmployerLandingPage />)
    const hero = container.querySelector('img[src="/employers/hero-team.webp"]')

    expect(hero).toHaveAttribute('alt', '')
    expect(screen.getByText('Illustrative hiring previews')).toBeInTheDocument()
    expect(screen.getByText(/Sample names and vacancies are illustrative/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Publish vacancy' })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Job title' })).not.toBeInTheDocument()
    expect(screen.getByText('Amara Okafor').closest('[aria-hidden="true"]')).toBeInTheDocument()
  })

  it('makes every in-page navigation destination available and preserves legal links', () => {
    const { container } = render(<EmployerLandingPage />)

    container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
      const destination = anchor.getAttribute('href')?.slice(1)
      expect(destination).toBeTruthy()
      expect(container.querySelector(`[id="${destination}"]`)).toBeInTheDocument()
    })
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy')
    expect(screen.getByRole('link', { name: 'Terms of service' })).toHaveAttribute('href', '/terms')
  })

  it('provides native keyboard-operable FAQ disclosures', () => {
    const { container } = render(<EmployerLandingPage />)
    const questions = container.querySelectorAll('details > summary')

    expect(questions).toHaveLength(employerFaqs.length)
    employerFaqs.forEach(({ question }) => expect(screen.getByText(question).tagName).toBe('SUMMARY'))
    const first = questions[0]
    expect(first.parentElement).not.toHaveAttribute('open')
    fireEvent.click(first)
    expect(first.parentElement).toHaveAttribute('open')
  })

  it('opens mobile navigation and restores focus to its control on Escape', () => {
    render(<EmployerLandingPage />)
    const button = screen.getByRole('button', { name: 'Open employer navigation' })

    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('navigation', { name: 'Employer mobile navigation' })).not.toBeInTheDocument()
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('navigation', { name: 'Employer mobile navigation' })
    within(menu).getByRole('link', { name: 'How it works' }).focus()
    fireEvent.keyDown(document, { key: 'Escape' })

    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
    expect(screen.queryByRole('navigation', { name: 'Employer mobile navigation' })).not.toBeInTheDocument()
  })

  it('closes the mobile menu after selecting a destination', () => {
    render(<EmployerLandingPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Open employer navigation' }))
    const menu = screen.getByRole('navigation', { name: 'Employer mobile navigation' })
    fireEvent.click(within(menu).getByRole('link', { name: 'How it works' }))
    expect(screen.getByRole('button', { name: 'Open employer navigation' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('has route-specific canonical and social metadata', () => {
    expect(metadata.title).toBe('For employers | Jobs Lounge')
    expect(metadata.alternates?.canonical).toMatch(/\/employers$/)
    expect(metadata.description).toContain('Mark Calthers Consulting')
    expect(metadata.openGraph).toMatchObject({ url: expect.stringMatching(/\/employers$/) })
  })
})
