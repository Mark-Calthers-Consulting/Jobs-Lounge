import type { UserRole } from '@/constants/enums'

export type StaffPermission =
  | 'admin:access'
  | 'recruitment:dashboard'
  | 'organizations:manage'
  | 'jobs:manage'
  | 'jobs:archive'
  | 'jobs:feature'
  | 'applications:review'
  | 'applications:analytics'
  | 'candidates:view'
  | 'blogs:manage'
  | 'team:manage'
  | 'team-emails:send'
  | 'announcements:manage'

const permissionsByRole: Partial<Record<UserRole, readonly StaffPermission[]>> = {
  'organization-manager': ['admin:access', 'organizations:manage'],
  admin: ['admin:access', 'recruitment:dashboard', 'jobs:manage'],
  recruiter: [
    'admin:access',
    'recruitment:dashboard',
    'jobs:manage',
    'jobs:archive',
    'jobs:feature',
    'applications:review',
    'candidates:view',
    'blogs:manage',
    'team-emails:send',
  ],
  'super-admin': [
    'admin:access',
    'recruitment:dashboard',
    'organizations:manage',
    'jobs:manage',
    'jobs:archive',
    'jobs:feature',
    'applications:review',
    'applications:analytics',
    'candidates:view',
    'blogs:manage',
    'team:manage',
    'team-emails:send',
    'announcements:manage',
  ],
}

export const hasStaffPermission = (
  subject: UserRole | { role: UserRole; organizationManagementEnabled?: boolean } | null | undefined,
  permission: StaffPermission,
) => {
  const role = typeof subject === 'string' ? subject : subject?.role
  if (role && permissionsByRole[role]?.includes(permission)) return true
  return permission === 'organizations:manage' && (role === 'admin' || role === 'recruiter') &&
    typeof subject === 'object' && subject?.organizationManagementEnabled === true
}

export const permissionForAdminPath = (pathname: string): StaffPermission => {
  if (pathname === '/admin-center') return 'recruitment:dashboard'
  if (pathname === '/admin-center/organizations' || pathname.startsWith('/admin-center/organizations/')) return 'organizations:manage'
  if (pathname === '/admin-center/jobs' || pathname.startsWith('/admin-center/jobs/')) return 'jobs:manage'
  if (
    pathname === '/admin-center/announcements'
    || pathname.startsWith('/admin-center/announcements/')
  ) {
    return 'announcements:manage'
  }
  if (pathname === '/admin-center/emails' || pathname.startsWith('/admin-center/emails/')) {
    return 'team-emails:send'
  }
  if (pathname === '/admin-center/team' || pathname.startsWith('/admin-center/team/')) {
    return 'team:manage'
  }
  if (
    pathname === '/admin-center/analytics'
    || pathname.startsWith('/admin-center/analytics/')
  ) {
    return 'applications:analytics'
  }
  if (
    pathname === '/admin-center/applications/analytics'
    || pathname.startsWith('/admin-center/applications/analytics/')
  ) {
    return 'applications:analytics'
  }
  if (
    pathname === '/admin-center/applications'
    || pathname.startsWith('/admin-center/applications/')
  ) {
    return 'applications:review'
  }
  if (
    pathname === '/admin-center/candidates'
    || pathname.startsWith('/admin-center/candidates/')
  ) {
    return 'candidates:view'
  }
  if (
    pathname === '/admin-center/blog'
    || pathname.startsWith('/admin-center/blog/')
  ) {
    return 'blogs:manage'
  }
  return 'admin:access'
}
