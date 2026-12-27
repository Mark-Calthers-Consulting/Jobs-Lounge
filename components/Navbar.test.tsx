import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import Navbar from './Navbar'

const state = vi.hoisted(() => ({
  pathname: '/vacancies',
  role: null as string | null,
}))

vi.mock('next/navigation', () => ({ usePathname: () => state.pathname }))
vi.mock('@/hooks/useUsers', () => ({
  useUser: () => ({ data: state.role ? { role: state.role } : undefined }),
}))
vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}))
vi.mock('next/link', () => ({
  default: ({ href, onClick, ...props }: ComponentProps<'a'>) => (
    <a {...props} href={href} onClick={(event) => { event.preventDefault(); onClick?.(event) }} />
  ),
}))

describe('public navigation', () => {
  beforeEach(() => {
    state.pathname = '/vacancies'
    state.role = null
  })

  it('links to the employer page alongside the existing public destinations', () => {
    render(<Navbar />)
    const navigation = screen.getByRole('navigation', { name: 'Primary navigation' })

    expect(within(navigation).getByRole('link', { name: 'For employers' })).toHaveAttribute('href', '/employers')
    expect(within(navigation).getByRole('link', { name: 'Vacancies' })).toHaveAttribute('aria-current', 'page')
    expect(within(navigation).getByRole('link', { name: 'For employers' })).not.toHaveAttribute('aria-current')
    expect(within(navigation).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/auth')
  })

  it('includes the employer destination in the mobile menu and closes after selection', () => {
    render(<Navbar />)
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }))
    const menu = document.getElementById('mobile-navigation-menu')!
    const employerLink = within(menu).getByRole('link', { name: 'For employers' })

    expect(employerLink).toHaveAttribute('href', '/employers')
    fireEvent.click(employerLink)
    expect(screen.getByRole('button', { name: 'Open navigation menu' })).toHaveAttribute('aria-expanded', 'false')
    expect(document.getElementById('mobile-navigation-menu')).not.toBeInTheDocument()
  })

  it('marks the employer destination as current without changing account navigation', () => {
    state.pathname = '/employers'
    state.role = 'user'
    render(<Navbar />)
    const navigation = screen.getByRole('navigation', { name: 'Primary navigation' })

    expect(within(navigation).getByRole('link', { name: 'For employers' })).toHaveAttribute('aria-current', 'page')
    expect(within(navigation).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard')
  })
})
