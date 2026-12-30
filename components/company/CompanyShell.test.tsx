import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyShell from './CompanyShell'

const state = vi.hoisted(() => ({
  pathname: '/company/register',
  user: null as null | { role: string },
}))

vi.mock('@/hooks/useUsers', () => ({ useUser: () => ({ data: state.user }) }))
vi.mock('@/hooks/useAuth', () => ({
  useLogout: () => ({ isPending: false, isError: false, mutate: vi.fn() }),
}))
vi.mock('next/navigation', () => ({
  usePathname: () => state.pathname,
  useRouter: () => ({ replace: vi.fn() }),
}))
vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}))

describe('company navigation', () => {
  beforeEach(() => {
    state.pathname = '/company/register'
    state.user = null
  })

  it.each(['/company/register', '/company/login'])(
    'keeps %s focused on companies without an MCC team sign-in link',
    (pathname) => {
      state.pathname = pathname
      render(<CompanyShell>Company access</CompanyShell>)
      const navigation = within(screen.getByRole('navigation', { name: 'Company navigation' }))

      expect(navigation.queryByRole('link', { name: 'MCC team sign in' })).not.toBeInTheDocument()
      expect(navigation.getByRole('link', { name: 'Company sign in' })).toHaveAttribute(
        'href', '/company/login',
      )
      expect(navigation.getByRole('link', { name: 'For employers' })).toHaveAttribute(
        'href', '/employers',
      )
      if (pathname === '/company/login') {
        expect(navigation.getByRole('link', { name: 'Company sign in' })).toHaveAttribute(
          'aria-current', 'page',
        )
      }
    },
  )

  it('preserves candidate and company navigation for signed-in candidate owners', () => {
    state.user = { role: 'user' }
    render(<CompanyShell>Company access</CompanyShell>)

    expect(screen.getByRole('link', { name: 'Candidate dashboard' })).toHaveAttribute(
      'href', '/dashboard',
    )
    expect(screen.getByRole('link', { name: 'My companies' })).toHaveAttribute('href', '/company')
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'MCC team sign in' })).not.toBeInTheDocument()
  })
})
