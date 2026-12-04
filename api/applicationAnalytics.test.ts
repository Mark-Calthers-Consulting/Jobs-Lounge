import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fetchApplicationConfirmationHealth,
  fetchVacancyAnalytics,
} from './applicationWorkspace'

afterEach(() => vi.unstubAllGlobals())
describe('recruitment analytics requests', () => {
  it('keeps fixed period, vacancy search, sort and five-row pagination in a private request', async () => {
    const result = { status: 'success', data: [], pagination: { total: 0 } }
    const fetch = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => result })
    vi.stubGlobal('fetch', fetch)
    expect(
      await fetchVacancyAnalytics(
        { preset: 'custom', from: '2026-11-27', to: '2026-12-03' },
        2,
        { search: 'sales', sort: 'reviewed' },
      ),
    ).toEqual(result)
    const params = new URL(fetch.mock.calls[0][0], 'https://example.test')
      .searchParams
    expect(Object.fromEntries(params)).toEqual({
      preset: 'custom',
      from: '2026-11-27',
      to: '2026-12-03',
      page: '2',
      limit: '5',
      search: 'sales',
      sort: 'reviewed',
    })
    expect(fetch.mock.calls[0][1]).toEqual({
      credentials: 'include',
      cache: 'no-store',
    })
  })
  it('loads confirmation health independently of recruitment date filters', async () => {
    const data = {
      queued: 2,
      sent: 20,
      failed: 1,
      retrying: 1,
      retentionDays: 30,
    }
    const fetch = vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({ status: 'success', data }),
      })
    vi.stubGlobal('fetch', fetch)
    expect(await fetchApplicationConfirmationHealth()).toEqual(data)
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/applications\/analytics\/confirmations$/),
      { credentials: 'include', cache: 'no-store' },
    )
  })
  it('surfaces access denial without treating private data as empty', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue({
          ok: false,
          status: 403,
          json: async () => ({
            status: 'error',
            message: 'Super-administrator access required',
          }),
        }),
    )
    await expect(fetchVacancyAnalytics({}, 1)).rejects.toThrow(
      'Super-administrator access required',
    )
    await expect(fetchApplicationConfirmationHealth()).rejects.toThrow(
      'Super-administrator access required',
    )
  })
})
