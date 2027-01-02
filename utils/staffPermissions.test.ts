import { describe, expect, it } from 'vitest'

import { hasStaffPermission, permissionForAdminPath } from './staffPermissions'

describe('staff permissions', () => {
  it.each(['admin', 'recruiter'] as const)('adds organization management without changing %s permissions', (role) => {
    const staff = { role, organizationManagementEnabled: true }
    expect(hasStaffPermission(staff, 'organizations:manage')).toBe(true)
    expect(hasStaffPermission({ role }, 'organizations:manage')).toBe(false)
    for (const permission of ['team:manage', 'team-emails:send', 'announcements:manage', 'applications:analytics', 'applications:review', 'jobs:manage', 'jobs:feature', 'candidates:view'] as const)
      expect(hasStaffPermission(staff, permission)).toBe(hasStaffPermission(role, permission))
    for (const role of ['user', 'employer'] as const)
      expect(hasStaffPermission({ role, organizationManagementEnabled: true }, 'organizations:manage')).toBe(false)
  })
  it('gives Organization Managers only organization administration and common staff access', () => {
    expect(hasStaffPermission('organization-manager', 'organizations:manage')).toBe(true)
    expect(hasStaffPermission('super-admin', 'organizations:manage')).toBe(true)
    for (const permission of ['jobs:manage', 'jobs:feature', 'applications:review', 'applications:analytics', 'candidates:view', 'blogs:manage', 'team:manage', 'team-emails:send', 'recruitment:dashboard'] as const) expect(hasStaffPermission('organization-manager', permission)).toBe(false)
    expect(hasStaffPermission('admin', 'organizations:manage')).toBe(false)
    expect(hasStaffPermission('recruiter', 'organizations:manage')).toBe(false)
    expect(permissionForAdminPath('/admin-center/organizations')).toBe('organizations:manage')
    expect(permissionForAdminPath('/admin-center')).toBe('recruitment:dashboard')
    expect(permissionForAdminPath('/admin-center/jobs/create')).toBe('jobs:manage')
  })
  it('grants base email-centre permission to recruiters and super administrators', () => {
    expect(hasStaffPermission('super-admin', 'team-emails:send')).toBe(true)
    expect(hasStaffPermission('recruiter', 'team-emails:send')).toBe(true)
    expect(hasStaffPermission('admin', 'team-emails:send')).toBe(false)
    expect(permissionForAdminPath('/admin-center/emails')).toBe('team-emails:send')
  })

  it('keeps announcement management exclusive to super-admins', () => {
    expect(hasStaffPermission('super-admin', 'announcements:manage')).toBe(true)
    expect(hasStaffPermission('recruiter', 'announcements:manage')).toBe(false)
    expect(hasStaffPermission('admin', 'announcements:manage')).toBe(false)
    expect(permissionForAdminPath('/admin-center/announcements')).toBe('announcements:manage')
  })

  it('keeps application analytics exclusive to super-admins', () => {
    expect(hasStaffPermission('super-admin', 'applications:analytics')).toBe(true)
    expect(hasStaffPermission('recruiter', 'applications:analytics')).toBe(false)
    expect(hasStaffPermission('admin', 'applications:analytics')).toBe(false)
    expect(permissionForAdminPath('/admin-center/analytics')).toBe('applications:analytics')
    expect(permissionForAdminPath('/admin-center/applications/analytics')).toBe('applications:analytics')
  })
})
