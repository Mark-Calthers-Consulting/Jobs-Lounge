import { describe, expect, it } from 'vitest'
import {
  calendarTotalCaption,
  chartPoints,
  changeLabel,
  lineCoordinates,
  reportFilename,
  pairedDaily,
  validRange,
  shiftDay,
} from './reporting'
import { recruitmentReport } from '@/test/fixtures/recruitmentReport'

describe('report calculations and labels', () => {
  it('handles zero baselines, growth, decline and unchanged activity', () => {
    expect(
      changeLabel({
        current: 4,
        previous: 0,
        change: 4,
        percentageChange: null,
      }),
    ).toBe('No comparison activity')
    expect(
      changeLabel({ current: 6, previous: 4, change: 2, percentageChange: 50 }),
    ).toBe('+2 (+50%)')
    expect(
      changeLabel({
        current: 0,
        previous: 4,
        change: -4,
        percentageChange: -100,
      }),
    ).toBe('−4 (-100%)')
    expect(
      changeLabel({ current: 4, previous: 4, change: 0, percentageChange: 0 }),
    ).toBe('No change (0%)')
  })
  it('uses daily points for shorter ranges and calendar weeks for longer ones without losing counts', () => {
    for (const days of [1, 30, 62, 90, 366]) {
      const report = recruitmentReport({ days })
      const source = report.recruitment.applications
      const points = chartPoints(source.daily, source.previousDaily)
      expect(
        points.reduce((total, point) => total + (point.current ?? 0), 0),
      ).toBe(source.current)
      expect(
        points.reduce((total, point) => total + (point.previous ?? 0), 0),
      ).toBe(source.previous)
      expect(points.length).toBeLessThanOrEqual(days > 62 ? 54 : days)
    }
  })
  it('keeps longer independent series complete and represents absent dates as null, not zero', () => {
    for (const [days, comparisonDays] of [
      [1, 7],
      [90, 366],
      [366, 7],
    ]) {
      const source = recruitmentReport({ days, comparisonDays }).recruitment
        .applications
      const points = chartPoints(source.daily, source.previousDaily)
      expect(points.reduce((sum, point) => sum + (point.current ?? 0), 0)).toBe(
        source.current,
      )
      expect(
        points.reduce((sum, point) => sum + (point.previous ?? 0), 0),
      ).toBe(source.previous)
      expect(
        points.at(-1)![days > comparisonDays ? 'previous' : 'current'],
      ).toBeNull()
      expect(pairedDaily(source.daily, source.previousDaily)).toHaveLength(
        Math.max(days, comparisonDays),
      )
    }
    expect(lineCoordinates([2, null, null], 100, 40, 2)).toBe('0,0')
  })
  it('validates real calendar dates and supports single-day and leap-day navigation', () => {
    expect(validRange('2024-02-29', '2024-02-29', '2026-12-10')).toBe(true)
    expect(shiftDay('2024-03-01', -1)).toBe('2024-02-29')
    expect(validRange('2026-02-30', '2026-03-01')).toBe(false)
    expect(validRange('2026-12-11', '2026-12-11', '2026-12-10')).toBe(false)
    expect(validRange('2024-01-01', '2025-01-01')).toBe(false)
  })
  it('handles a one day range and empty counts without invalid SVG coordinates', () => {
    expect(lineCoordinates([0], 100, 40, 0)).toBe('50,40')
    expect(lineCoordinates([1, 2], 100, 40, 2)).toBe('0,20 100,0')
  })
  it('uses dates rather than candidate data in the report filename', () => {
    expect(reportFilename(recruitmentReport(), 'pdf')).toBe(
      'jobs-lounge-recruitment-2026-08-28-to-2026-09-26.pdf',
    )
  })
  it('uses authoritative calendar-total dates, with clear fallbacks for older responses', () => {
    const report = recruitmentReport()
    expect(calendarTotalCaption(report, 'week')).toBe(
      '21 Sept – 27 Sept · so far',
    )
    expect(calendarTotalCaption(report, 'today')).toBe('27 Sept · so far')
    expect(
      calendarTotalCaption(
        { ...report, applicationPeriods: undefined },
        'week',
      ),
    ).toBe('Monday through now')
    expect(calendarTotalCaption(report, 'allTime')).toBe(
      'All recorded applications',
    )
  })
})
