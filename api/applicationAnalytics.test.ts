import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  analyticsParams,
  fetchApplicationAnalyticsSummary,
  fetchApplicationConfirmationHealth,
  fetchVacancyAnalytics,
  downloadRecruitmentAnalytics,
} from './applicationWorkspace'

vi.mock('./csrf', () => ({
  csrfFetch: (url: string, init?: RequestInit) => fetch(url, init),
}))

afterEach(() => vi.unstubAllGlobals())

describe('analytics period transport', () => {
  it('serializes true and false explicitly rather than dropping the completed-day choice', () => {
    expect(
      analyticsParams({ preset: 'last7', includeToday: true }).get(
        'includeToday',
      ),
    ).toBe('true')
    expect(
      analyticsParams({ preset: 'last7', includeToday: false }).get(
        'includeToday',
      ),
    ).toBe('false')
    expect(analyticsParams({ preset: 'today' }).has('includeToday')).toBe(false)
  })

  it('passes the requested selection to summary, vacancy and CSV endpoints', async () => {
    const fetchMock = vi.fn<typeof fetch>(
      async () =>
        new Response(JSON.stringify({ status: 'success', data: {} }), {
          headers: { 'Content-Type': 'application/json' },
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
    await fetchApplicationAnalyticsSummary({
      preset: 'last7',
      includeToday: false,
    })
    expect(
      new URL(
        fetchMock.mock.calls[0][0] as string,
        'https://test.invalid',
      ).searchParams.get('includeToday'),
    ).toBe('false')
    await fetchVacancyAnalytics({ preset: 'today' }, 1)
    expect(
      new URL(
        fetchMock.mock.calls[1][0] as string,
        'https://test.invalid',
      ).searchParams.get('preset'),
    ).toBe('today')
    await downloadRecruitmentAnalytics({
      preset: 'last30',
      includeToday: true,
    })
    expect(
      JSON.parse((fetchMock.mock.calls[2][1] as RequestInit).body as string),
    ).toEqual({ preset: 'last30', includeToday: true })
  })
  it('transports independent comparison dates without changing either range', async () => {
    const selection = {
      preset: 'custom' as const,
      from: '2026-11-12',
      to: '2026-11-18',
      comparison: 'custom' as const,
      compareFrom: '2026-10-01',
      compareTo: '2026-10-31',
    }
    const fetchMock = vi.fn<typeof fetch>(
      async () =>
        new Response(JSON.stringify({ status: 'success', data: {} }), {
          headers: { 'Content-Type': 'application/json' },
        }),
    )
    vi.stubGlobal('fetch', fetchMock)
    await fetchApplicationAnalyticsSummary(selection)
    await fetchVacancyAnalytics(selection, 1)
    for (const [url] of fetchMock.mock.calls) {
      const params = new URL(url as string, 'https://test.invalid').searchParams
      for (const [key, value] of Object.entries(selection))
        expect(params.get(key)).toBe(value)
    }
    await downloadRecruitmentAnalytics(selection)
    expect(JSON.parse(fetchMock.mock.calls[2][1]!.body as string)).toEqual(
      selection,
    )
  })
})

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
    const fetch = vi.fn().mockResolvedValue({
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
      vi.fn().mockResolvedValue({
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
