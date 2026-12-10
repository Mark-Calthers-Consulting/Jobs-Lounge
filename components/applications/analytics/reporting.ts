import type {
  AnalyticsComparison,
  AnalyticsDaily,
  ApplicationAnalyticsSummary,
} from '@/types/types'

export const count = (value: number) => value.toLocaleString('en-NG')
export const rate = (value: number) =>
  new Intl.NumberFormat('en-NG', { maximumFractionDigits: 2 }).format(value)
export const shiftDay = (date: string, days: number) =>
  new Date(Date.parse(`${date}T12:00:00Z`) + days * 86400000)
    .toISOString()
    .slice(0, 10)
export const validRange = (from?: string, to?: string, today?: string) => {
  const validDate = (date?: string) =>
    Boolean(
      date &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) === date,
    )
  return (
    validDate(from) &&
    validDate(to) &&
    from! <= to! &&
    (Date.parse(to!) - Date.parse(from!)) / 86400000 < 366 &&
    (!today || to! <= today)
  )
}
export const pairedDaily = (daily: AnalyticsDaily, previous: AnalyticsDaily) =>
  Array.from(
    { length: Math.max(daily.length, previous.length) },
    (_, index) => ({ selected: daily[index], comparison: previous[index] }),
  )
export const calendarDate = (date: string) =>
  new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`))
export const shortDate = (date: string) =>
  new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`))

export const calendarTotalCaption = (
  report: ApplicationAnalyticsSummary,
  key: 'today' | 'week' | 'month' | 'allTime',
) => {
  const dates = key !== 'allTime' ? report.applicationPeriods?.[key] : undefined
  if (!dates)
    return {
      today: 'Since midnight',
      week: 'Monday through now',
      month: 'Month to date',
      allTime: 'All recorded applications',
    }[key]
  return `${dates.fromDate === dates.throughDate ? shortDate(dates.fromDate) : `${shortDate(dates.fromDate)} – ${shortDate(dates.throughDate)}`} · so far`
}
export const changeLabel = ({
  previous,
  change,
  percentageChange,
}: AnalyticsComparison) => {
  if (previous === 0) return 'No comparison activity'
  if (change === 0) return 'No change (0%)'
  return `${change > 0 ? '+' : '−'}${rate(Math.abs(change))} (${percentageChange! > 0 ? '+' : ''}${percentageChange}%)`
}
export const reportFilename = (
  report: ApplicationAnalyticsSummary,
  extension: 'pdf' | 'csv',
) =>
  `jobs-lounge-recruitment-${report.recruitment.period.fromDate}-to-${report.recruitment.period.throughDate}.${extension}`

const buckets = (daily: AnalyticsDaily, weekly: boolean) => {
  const result = new Map<
    string,
    { from: string; through: string; count: number; days: number }
  >()
  daily.forEach((row) => {
    const date = new Date(`${row.date}T12:00:00Z`)
    const key = weekly
      ? shiftDay(row.date, -((date.getUTCDay() + 6) % 7))
      : row.date
    const point = result.get(key) || {
      from: row.date,
      through: row.date,
      count: 0,
      days: 0,
    }
    point.count += row.count
    point.through = row.date
    point.days += 1
    result.set(key, point)
  })
  return [...result.values()]
}
export const chartPoints = (
  daily: AnalyticsDaily,
  previousDaily: AnalyticsDaily,
) => {
  const weekly = Math.max(daily.length, previousDaily.length) > 62
  const selected = buckets(daily, weekly),
    comparison = buckets(previousDaily, weekly)
  return Array.from(
    { length: Math.max(selected.length, comparison.length) },
    (_, index) => ({
      date: selected[index]?.from || comparison[index].from,
      label: `${weekly ? 'Week' : 'Day'} ${index + 1}`,
      current: selected[index]?.count ?? null,
      previous: comparison[index]?.count ?? null,
      selected: selected[index],
      comparison: comparison[index],
      weekly,
    }),
  )
}

export const lineCoordinates = (
  values: Array<number | null>,
  width: number,
  height: number,
  highest: number,
) =>
  values
    .flatMap((value, index) =>
      value === null
        ? []
        : [
            `${values.length === 1 ? width / 2 : (index / (values.length - 1)) * width},${height - (value / Math.max(1, highest)) * height}`,
          ],
    )
    .join(' ')
