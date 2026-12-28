import { describe, expect, it } from 'vitest'
import { landingPageForRole, loginPageForArea, roleCanAccessArea, safeNextPath } from './authRouting'
describe('company and MCC authentication routing', () => {
  it('separates company membership from candidate and MCC access', () => {
    expect(roleCanAccessArea('user', 'company')).toBe(true)
    expect(roleCanAccessArea('user', 'candidate')).toBe(true)
    expect(roleCanAccessArea('employer', 'company')).toBe(true)
    expect(roleCanAccessArea('employer', 'candidate')).toBe(false)
    expect(roleCanAccessArea('employer', 'admin')).toBe(false)
    expect(roleCanAccessArea('organization-manager', 'admin')).toBe(true)
    expect(roleCanAccessArea('organization-manager', 'company')).toBe(false)
    expect(landingPageForRole('organization-manager')).toBe('/admin-center/organizations')
    expect(landingPageForRole('employer')).toBe('/company')
    expect(loginPageForArea('company')).toBe('/company/login')
  })
  it('restricts return paths to the intended area and prevents loops or ambiguous URLs', () => {
    expect(safeNextPath('/company?view=requests', 'company')).toBe('/company?view=requests')
    for (const path of ['//evil.example', '/admin-center', '/company/../admin-center', '/company/%2e%2e/admin-center', '/company/login', '/company/register?next=x', '/company/\\evil', '/company/%5cevil', '/company/\npath']) expect(safeNextPath(path, 'company')).toBeUndefined()
    expect(safeNextPath('/admin-center/login?next=x', 'admin')).toBeUndefined()
  })
})
