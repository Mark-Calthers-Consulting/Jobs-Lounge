import type { ReactNode } from 'react'
import type { UserRole } from '@/constants/enums'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AdminSidebar from './AdminSidebar'

let role: UserRole = 'admin'
let organizationManagementEnabled = false
vi.mock('next/navigation', () => ({ usePathname: () => '/admin-center', useRouter: () => ({ push: vi.fn() }) }))
vi.mock('next/link', () => ({ default: ({ href, children, ...props }: { href: string; children: ReactNode }) => <a href={href} {...props}>{children}</a> }))
vi.mock('next/image', () => ({ default: () => <span /> }))
vi.mock('@/hooks/useUsers', () => ({ useUser: () => ({ data: { _id: 'staff', role, organizationManagementEnabled } }) }))
vi.mock('@/hooks/useAuth', () => ({ useLogout: () => ({ mutateAsync: vi.fn() }) }))
vi.mock('@/hooks/useSettings', () => ({ useStaffFeatureSettings: () => ({ data: { candidateEmail: { enabled: false } } }) }))
vi.mock('@/components/SidebarAccount', () => ({ default: () => <span>Account</span> }))
vi.mock('@/components/team-notifications/AdminNotificationBell', () => ({ default: () => <button>Notifications</button> }))

beforeEach(() => { role = 'admin'; organizationManagementEnabled = false })
describe('organization management navigation', () => {
  it.each(['admin', 'recruiter'] as const)('adds Organizations without replacing the %s dashboard', (value) => {
    role = value; organizationManagementEnabled = true
    render(<AdminSidebar />)
    expect(screen.getByRole('link', { name: 'Organizations' })).toHaveAttribute('href', '/admin-center/organizations')
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/admin-center')
    expect(screen.queryByRole('link', { name: 'Team' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument()
  })
  it.each(['admin', 'recruiter'] as const)('keeps Organizations hidden from unselected %s staff', (value) => {
    role = value
    render(<AdminSidebar />)
    expect(screen.queryByRole('link', { name: 'Organizations' })).not.toBeInTheDocument()
  })
  it('retains the standalone Organization Manager navigation', () => {
    role = 'organization-manager'
    render(<AdminSidebar />)
    expect(screen.getByRole('link', { name: 'Organizations' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Dashboard' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Jobs' })).not.toBeInTheDocument()
  })
})
