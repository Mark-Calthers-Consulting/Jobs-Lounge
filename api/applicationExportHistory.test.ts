import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchApplicationExportHistory } from './applicationWorkspace'

afterEach(() => { vi.unstubAllGlobals() })

describe('export history API', () => {
  it('uses authenticated private GET requests and preserves page, limit and type', async () => {
    const result = { status: 'success', count: 0, data: [], pagination: {}, retentionDays: 365 }
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => result })
    vi.stubGlobal('fetch', fetch)
    expect(await fetchApplicationExportHistory({ page: 2, limit: 10, type: 'vacancy-summary' })).toEqual(result)
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/admin/applications/exports/history?page=2&limit=10&type=vacancy-summary'),
      { credentials: 'include', cache: 'no-store' },
    )
  })

  it('defaults to all recorded export types', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'success', data: [] }) })
    vi.stubGlobal('fetch', fetch)
    await fetchApplicationExportHistory()
    expect(fetch.mock.calls[0][0]).toMatch(/\/exports\/history\?page=1&limit=20$/)
  })

  it('surfaces access denial instead of treating it as an empty history', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false, status: 403,
      json: async () => ({ status: 'error', code: 'SUPER_ADMIN_REQUIRED', message: 'Super-administrator access required' }),
    }))
    await expect(fetchApplicationExportHistory()).rejects.toThrow('Super-administrator access required')
  })
})
