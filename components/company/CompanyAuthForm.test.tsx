import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CompanyAuthForm from './CompanyAuthForm'
const state = vi.hoisted(() => ({
  user: null as null | { role: string; email: string },
  registerEmployer: vi.fn(),
  loginUser: vi.fn(),
  replace: vi.fn(),
}))
vi.mock('@/hooks/useUsers', () => ({
  useUser: () => ({ data: state.user, isPending: false, isError: false }),
}))
vi.mock('@/components/PlatformSettingsProvider', () => ({
  usePlatformSettings: () => ({ companyRegistrationEnabled: true }),
}))
vi.mock('@/api/organizations', () => ({ registerEmployer: state.registerEmployer }))
vi.mock('@/api/auth', () => ({ loginUser: state.loginUser }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: state.replace }) }))
vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    <span role="img" aria-label={alt} data-src={src} />
  ),
}))
const mount = (register = false) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}
    >
      <CompanyAuthForm register={register} />
    </QueryClientProvider>,
  )
describe('company authentication', () => {
  beforeEach(() => {
    state.user = null
    vi.clearAllMocks()
  })
  it('reuses a signed-in candidate identity instead of creating another account', () => {
    state.user = { role: 'user', email: 'amina@example.test' }
    mount(true)
    expect(
      screen.getByText(/Your candidate profile and applications stay unchanged/),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue to company access' })).toHaveAttribute(
      'href',
      '/company',
    )
    expect(screen.queryByLabelText('Email address')).not.toBeInTheDocument()
  })
  it('keeps MCC staff in their own portal', () => {
    state.user = { role: 'organization-manager', email: 'manager@example.test' }
    mount(true)
    expect(screen.getByRole('link', { name: 'Open MCC workspace' })).toHaveAttribute(
      'href',
      '/admin-center/organizations',
    )
    expect(
      screen.queryByRole('button', { name: 'Create account and verify email' }),
    ).not.toBeInTheDocument()
  })
  it('signs in with the existing password endpoint and opens company access', async () => {
    state.loginUser.mockResolvedValue({ _id: 'owner', role: 'user' })
    mount()
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'amina@example.test' },
    })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'safe-password' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Sign in' }).closest('form')!)
    await waitFor(() => expect(state.replace).toHaveBeenCalledWith('/company'))
    expect(state.loginUser).toHaveBeenCalledWith({
      email: 'amina@example.test',
      password: 'safe-password',
    })
    expect(screen.getByRole('link', { name: 'Forgot password?' })).toHaveAttribute(
      'href',
      '/forgot-password?area=company',
    )
  })
})
