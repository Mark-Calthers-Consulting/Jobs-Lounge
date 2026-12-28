import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import AdminProfileClient from './AdminProfileClient'

const user = vi.hoisted(() => ({
  _id: '507f1f77bcf86cd799439011',
  firstName: 'Tomi', lastName: 'Bello', name: 'Tomi Bello',
  email: 'tomi@example.test', telephone: '+2348012345678',
  role: 'organization-manager', emailVerified: true,
  createdAt: '2026-12-28T10:00:00Z',
}))
vi.mock('@/hooks/useUsers', () => ({
  useUser: () => ({ data: user, isLoading: false, isError: false }),
  useUpdateStaffProfile: () => ({ isPending: false, mutateAsync: vi.fn() }),
}))

it('labels the Organization Manager accurately on the shared staff profile', () => {
  render(<AdminProfileClient />)
  expect(screen.getByText('Organization Manager')).toBeInTheDocument()
  expect(screen.queryByText('Administrator', { exact: true })).not.toBeInTheDocument()
})
