import type { User } from '@/types/types'

export type ProtectedArea = 'candidate' | 'admin' | 'company'

export const landingPageForRole = (role?: User['role']) => {
  if (role === 'organization-manager') return '/admin-center/organizations'
  if (role === 'employer') return '/company'
  if (role === 'admin' || role === 'recruiter' || role === 'super-admin') return '/admin-center'
  return '/dashboard'
}

export const loginPageForArea = (area: ProtectedArea) => (
  area === 'admin' ? '/admin-center/login' : area === 'company' ? '/company/login' : '/auth'
)

export const roleCanAccessArea = (role: User['role'] | undefined, area: ProtectedArea) => (
  area === 'admin'
    ? role === 'admin' || role === 'recruiter' || role === 'super-admin' || role === 'organization-manager'
    : area === 'company' ? role === 'user' || role === 'employer' : role === 'user'
)

export const safeNextPath = (
  value: string | string[] | undefined,
  area: ProtectedArea,
) => {
  const path = Array.isArray(value) ? value[0] : value
  if (!path || !path.startsWith('/') || path.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(path) || /%2f|%5c/i.test(path)) {
    return undefined
  }

  const allowedPrefix = area === 'admin' ? '/admin-center' : area === 'company' ? '/company' : '/dashboard'
  const parsed = new URL(path, 'https://jobslounge.invalid')
  if (parsed.origin !== 'https://jobslounge.invalid') return undefined
  if (parsed.pathname !== allowedPrefix && !parsed.pathname.startsWith(`${allowedPrefix}/`)) return undefined
  if (area === 'admin' && /^\/admin-center\/login\/?$/.test(parsed.pathname)) return undefined
  if (area === 'company' && /^\/company\/(?:login|register)\/?$/.test(parsed.pathname)) return undefined

  return `${parsed.pathname}${parsed.search}${parsed.hash}`
}
