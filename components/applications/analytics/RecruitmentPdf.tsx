import React from 'react'
import {
  Document,
  Page,
  View,
  Text,
  Image as PdfImage,
  Svg,
  G,
  Line,
  Polyline,
  Rect,
  Circle,
  Font,
  StyleSheet,
  pdf,
} from '@react-pdf/renderer'
import type {
  AnalyticsComparison,
  AnalyticsDaily,
  ApplicationAnalyticsSummary,
} from '@/types/types'
import {
  calendarDate,
  changeLabel,
  chartPoints,
  count,
  lineCoordinates,
  reportFilename,
  rate,
} from './reporting'
import { saveDownloadedFile } from '@/api/applicationWorkspace'

const navy = '#10264b'
const muted = '#617086'
const red = '#c6283d'
const stages = [
  ['pending', 'Awaiting review', navy],
  ['reviewed', 'In review', '#bd7b16'],
  ['shortlisted', 'Shortlisted', '#237c69'],
  ['hired', 'Hired', '#0e7490'],
  ['rejected', 'Rejected', red],
] as const
const s = StyleSheet.create({
  page: {
    width: 595.28,
    height: 841.89,
    padding: 36,
    paddingBottom: 48,
    fontFamily: 'GeistReport',
    fontSize: 9,
    color: navy,
    backgroundColor: '#ffffff',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: { fontSize: 9, color: muted, letterSpacing: 1 },
  title: { fontSize: 24, fontWeight: 600, marginTop: 12, marginBottom: 4 },
  subtitle: { fontSize: 9, color: muted, lineHeight: 1.5 },
  section: { marginTop: 14 },
  sectionTitle: { fontSize: 12, fontWeight: 600, marginBottom: 4 },
  footnote: { fontSize: 9, color: muted, lineHeight: 1.5 },
  metric: {
    width: '32%',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#f2f5fa',
  },
  metricLabel: { fontSize: 9, color: muted },
  metricValue: { fontSize: 24, fontWeight: 600, marginTop: 4, marginBottom: 4 },
  metricChange: { fontSize: 9, fontWeight: 600 },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    color: muted,
    fontSize: 9,
  },
  box: { borderRadius: 8, padding: 12, border: '1px solid #dce3ec' },
})

export const registerReportFonts = (root: string) => {
  Font.register({
    family: 'GeistReport',
    fonts: [
      { src: `${root}/fonts/geist/Geist-Regular.ttf`, fontWeight: 400 },
      { src: `${root}/fonts/geist/Geist-SemiBold.ttf`, fontWeight: 600 },
    ],
  })
  Font.registerHyphenationCallback((word) => [word])
}

const truncate = (text: string, length: number) =>
  text.length > length ? `${text.slice(0, length - 1)}…` : text
const Footer = ({
  page,
  report,
}: {
  page: number
  report: ApplicationAnalyticsSummary
}) => (
  <View fixed style={s.footer}>
    <View>
      <Text>Jobs Lounge · Recruitment report · {report.timeZone}</Text>
      <Text style={{ fontSize: 8, marginTop: 3 }}>
        Generated{' '}
        {new Intl.DateTimeFormat('en-NG', {
          timeZone: report.timeZone,
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(report.generatedAt))}
      </Text>
    </View>
    <Text>{page} / 2</Text>
  </View>
)
const Stat = ({
  label,
  value,
}: {
  label: string
  value: AnalyticsComparison
}) => (
  <View style={s.metric}>
    <Text style={s.metricLabel}>{label}</Text>
    <Text style={s.metricValue}>{count(value.current)}</Text>
    <Text style={s.metricChange}>{changeLabel(value)}</Text>
    <Text style={{ ...s.footnote, marginTop: 4 }}>
      Comparison: {count(value.previous)}
      {value.previous === 0 ? ` · Change +${count(value.change)}` : ''}
    </Text>
  </View>
)

function Trend({
  daily,
  previousDaily,
  colour = navy,
  compact = false,
}: {
  daily: AnalyticsDaily
  previousDaily: AnalyticsDaily
  colour?: string
  compact?: boolean
}) {
  const points = chartPoints(daily, previousDaily)
  const peak = Math.max(
    0,
    ...points.flatMap((point) => [point.current ?? 0, point.previous ?? 0]),
  )
  const max = Math.max(1, peak)
  const width = 475,
    height = compact ? 64 : 88
  return (
    <View style={{ marginTop: 8 }}>
      <Svg width="523" height={height + 28} viewBox={`0 0 523 ${height + 28}`}>
        {[0, 0.5, 1].map((fraction) => (
          <Line
            key={fraction}
            x1="36"
            x2="511"
            y1={8 + fraction * height}
            y2={8 + fraction * height}
            stroke="#e2e8f0"
            strokeWidth="0.7"
          />
        ))}
        <G transform="translate(36 8)">
          <Polyline
            points={lineCoordinates(
              points.map((point) => point.previous),
              width,
              height,
              max,
            )}
            fill="none"
            stroke="#99a5b5"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <Polyline
            points={lineCoordinates(
              points.map((point) => point.current),
              width,
              height,
              max,
            )}
            fill="none"
            stroke={colour}
            strokeWidth="2"
          />
          {(['current', 'previous'] as const).map((series) =>
            points.map((point, index) =>
              point[series] === null ? null : (
                <Circle
                  key={`${series}-${index}`}
                  cx={
                    points.length === 1
                      ? width / 2
                      : (index / (points.length - 1)) * width
                  }
                  cy={height - (point[series]! / max) * height}
                  r="2"
                  fill={series === 'current' ? colour : '#99a5b5'}
                />
              ),
            ),
          )}
        </G>
      </Svg>
      <View style={{ ...s.row, marginTop: -12 }}>
        <Text style={s.footnote}>{points[0]?.label}</Text>
        <Text style={s.footnote}>
          Peak {count(peak)} ·{' '}
          {points[0]?.weekly
            ? 'Calendar weeks; boundary weeks may be partial'
            : 'Daily counts'}
        </Text>
        <Text style={s.footnote}>{points.at(-1)?.label}</Text>
      </View>
      <View
        style={{
          ...s.row,
          justifyContent: 'flex-start',
          gap: 12,
          marginTop: 4,
        }}
      >
        <Text style={{ fontSize: 9, color: colour }}>━━ Selected period</Text>
        <Text style={{ fontSize: 9, color: muted }}>
          ┄┄ Comparison period, aligned by{' '}
          {points[0]?.weekly ? 'week position' : 'day'}
        </Text>
      </View>
    </View>
  )
}

export function RecruitmentReportDocument({
  report,
  assetRoot,
}: {
  report: ApplicationAnalyticsSummary
  assetRoot: string
}) {
  const r = report.recruitment
  const unequal =
    r.period.dayCount !== (r.period.previousDayCount || r.period.dayCount)
  const rangeNotice = [
    r.period.incomplete || r.period.previousIncomplete
      ? `Today is still in progress in ${r.period.incomplete && r.period.previousIncomplete ? 'both periods' : r.period.incomplete ? 'the selected period' : 'the comparison period'}. Daily averages use calendar days.`
      : '',
    unequal
      ? 'Different lengths: totals are not duration adjusted. Compare daily averages.'
      : '',
    r.period.overlapping
      ? 'Periods overlap; shared dates count independently in both.'
      : '',
  ]
    .filter(Boolean)
    .join(' ')
  const leaders = r.topVacancies.slice(0, 10)
  const largest = Math.max(1, ...leaders.map((row) => row.applications))
  return (
    <Document
      title="Jobs Lounge recruitment report"
      author="Jobs Lounge"
      subject={`${r.period.fromDate} to ${r.period.throughDate}`}
      language="en-NG"
    >
      <Page size="A4" style={s.page}>
        <View style={s.row}>
          <View style={{ width: 420 }}>
            <Text style={s.eyebrow}>RECRUITMENT INTELLIGENCE</Text>
            <Text style={s.title}>Applications, in perspective.</Text>
          </View>
          <PdfImage
            src={`${assetRoot}/report-logo.png`}
            style={{ width: 59, height: 40 }}
          />
        </View>
        <Text style={s.subtitle}>
          Selected period: {calendarDate(r.period.fromDate)} to{' '}
          {calendarDate(r.period.throughDate)} · {r.period.dayCount} calendar{' '}
          {r.period.dayCount === 1 ? 'day' : 'days'}
        </Text>
        <Text style={s.subtitle}>
          Comparison period: {calendarDate(r.period.previousFromDate)} to{' '}
          {calendarDate(r.period.previousThroughDate)} ·{' '}
          {r.period.previousDayCount || r.period.dayCount} calendar days
        </Text>
        {rangeNotice ? <Text style={s.subtitle}>{rangeNotice}</Text> : null}
        <View style={{ ...s.row, alignItems: 'stretch', marginTop: 18 }}>
          <Stat
            label="Applications received"
            value={r.applications.comparison}
          />
          <Stat
            label="Distinct applicants"
            value={r.applications.applicantComparison}
          />
          <Stat label="New registrations" value={r.registrations} />
        </View>
        {unequal ? (
          <View style={{ marginTop: 8 }}>
            {(
              [
                ['Applications', r.applications.dailyAverage],
                ['Registrations', r.registrations.dailyAverage],
              ] as const
            ).map(([label, average]) =>
              average ? (
                <Text key={label} style={s.footnote}>
                  {label} per day: {rate(average.current)} selected ·{' '}
                  {rate(average.previous)} comparison · {changeLabel(average)}
                </Text>
              ) : null,
            )}
          </View>
        ) : null}
        <View style={s.section}>
          <Text style={s.sectionTitle}>Application activity</Text>
          <Text style={s.footnote}>
            Applications received in the selected and comparison periods.
          </Text>
          <Trend
            daily={r.applications.daily}
            previousDaily={r.applications.previousDaily}
          />
        </View>
        <View style={s.section}>
          <View style={s.row}>
            <Text style={s.sectionTitle}>Where applications are going</Text>
            <Text style={s.footnote}>Top {leaders.length || 10} vacancies</Text>
          </View>
          {leaders.length ? (
            leaders.map((vacancy, index) => (
              <View key={vacancy.jobId} style={{ marginTop: 4 }}>
                <View style={s.row}>
                  <Text style={{ fontSize: 9, width: 455 }}>
                    {index + 1}.{' '}
                    {truncate(
                      `${vacancy.title}${vacancy.company ? ` · ${vacancy.company}` : ''}`,
                      95,
                    )}
                  </Text>
                  <Text style={{ fontSize: 9, fontWeight: 600 }}>
                    {count(vacancy.applications)}
                  </Text>
                </View>
                <Svg width="523" height="5" style={{ marginTop: 3 }}>
                  <Rect
                    x="0"
                    y="0"
                    width="523"
                    height="4"
                    rx="2"
                    fill="#edf1f7"
                  />
                  <Rect
                    x="0"
                    y="0"
                    width={(vacancy.applications / largest) * 523}
                    height="4"
                    rx="2"
                    fill={navy}
                  />
                </Svg>
              </View>
            ))
          ) : (
            <View style={{ ...s.box, marginTop: 12 }}>
              <Text>
                No vacancies received applications in the selected period.
              </Text>
            </View>
          )}
          <Text style={{ ...s.footnote, marginTop: 8 }}>
            Ranked by application count, not views. The CSV includes the
            complete vacancy breakdown.
          </Text>
        </View>
        <Footer page={1} report={report} />
      </Page>
      <Page size="A4" style={s.page}>
        <View style={s.row}>
          <View style={{ width: 420 }}>
            <Text style={s.eyebrow}>CANDIDATES &amp; REVIEW WORKLOAD</Text>
            <Text style={s.title}>Candidates and review.</Text>
          </View>
          <PdfImage
            src={`${assetRoot}/report-logo.png`}
            style={{ width: 59, height: 40 }}
          />
        </View>
        <Text style={s.subtitle}>
          {calendarDate(r.period.fromDate)} to{' '}
          {calendarDate(r.period.throughDate)}
        </Text>
        <View style={s.section}>
          <Text style={s.sectionTitle}>Candidate registrations</Text>
          <Text style={s.footnote}>
            {count(r.registrations.current)} registrations ·{' '}
            {changeLabel(r.registrations)} · {count(r.registrations.previous)}{' '}
            in comparison period
          </Text>
          <Trend
            daily={r.registrations.daily}
            previousDaily={r.registrations.previousDaily}
            colour={red}
            compact
          />
        </View>
        <View style={s.section}>
          <View style={{ ...s.row, alignItems: 'stretch', gap: 10 }}>
          {r.reviews ? (
            <View style={{ ...s.box, padding: 10, width: r.hiring ? '49%' : '100%' }}>
              <Text style={s.sectionTitle}>
                Applications reviewed · {count(r.reviews.current)}
              </Text>
              <Text style={s.footnote}>
                {count(r.reviews.receivedThisPeriod.count)} received this period
                ({r.reviews.receivedThisPeriod.percentage}%) ·{' '}
                {count(r.reviews.receivedEarlier.count)} received earlier (
                {r.reviews.receivedEarlier.percentage}%)
              </Text>
              <Text style={{ ...s.footnote, marginTop: 3 }}>
                {count(r.reviews.shortlisted)} shortlisted ·{' '}
                {count(r.reviews.rejected)} rejected · First review:{' '}
                {r.reviews.averageFirstReviewDays === null
                  ? 'not available'
                  : `${r.reviews.averageFirstReviewDays} days on average`}
              </Text>
            </View>
          ) : null}
          {r.hiring ? <View style={{ ...s.box, padding: 10, width: r.reviews ? '49%' : '100%' }}>
            <Text style={s.sectionTitle}>Hiring outcomes</Text>
            <Text style={s.footnote}>Hired applications: {count(r.hiring.hires.current)} · People: {count(r.hiring.people.current)} · Vacancies: {count(r.hiring.vacancies.current)}</Text>
            <Text style={s.footnote}>Comparison hires: {count(r.hiring.hires.previous)} · {changeLabel(r.hiring.hires)}</Text>
            <Text style={{ ...s.footnote, marginTop: 3 }}>By actual hire date. Current snapshot: {count(r.hiring.snapshot.hires)} hires · {count(r.hiring.snapshot.people)} people · {count(r.hiring.snapshot.vacancies)} vacancies. Hire rate: {r.hiring.snapshot.applicationHireRate === null ? 'not available' : `${r.hiring.snapshot.applicationHireRate}%`} of all retained applications.</Text>
          </View> : null}
          </View>
          <Text style={{ ...s.sectionTitle, marginTop: r.reviews || r.hiring ? 8 : 0 }}>
            Current review stages
          </Text>
          <Text style={s.footnote}>
            Current state of applications received in the selected period, not a
            historical funnel.
          </Text>
          <View style={{ ...s.row, marginTop: 12, alignItems: 'flex-start' }}>
            {stages.map(([key, label, colour]) => (
              <View key={key} style={{ width: '19%' }}>
                <Text style={{ fontSize: 9, color: colour }}>{label}</Text>
                <Text style={{ fontSize: 18, fontWeight: 600, marginTop: 4 }}>
                  {count(r.applications.currentStages[key])}
                </Text>
              </View>
            ))}
          </View>
          <Svg width="523" height="12" style={{ marginTop: 12 }}>
            {stages.map(([key, , colour], index) => (
              <Rect
                key={key}
                x={
                  (stages
                    .slice(0, index)
                    .reduce(
                      (total, [stage]) =>
                        total + r.applications.currentStages[stage],
                      0,
                    ) /
                    Math.max(1, r.applications.current)) *
                  523
                }
                y="0"
                width={
                  (r.applications.currentStages[key] /
                    Math.max(1, r.applications.current)) *
                  523
                }
                height="10"
                fill={colour}
              />
            ))}
          </Svg>
        </View>
        <View style={s.section}>
          <Text style={s.sectionTitle}>
            Candidate snapshot · current accounts
          </Text>
          <View style={{ ...s.row, alignItems: 'stretch', marginTop: 8 }}>
            {[
              ['Registered candidates', r.candidates.registered],
              ['Profiles complete now', r.candidates.profilesComplete],
              ['Have applied at least once', r.candidates.everApplied],
            ].map(([label, value]) => (
              <View key={label} style={s.metric}>
                <Text style={s.metricLabel}>{label}</Text>
                <Text style={{ ...s.metricValue, fontSize: 18 }}>
                  {count(value as number)}
                </Text>
              </View>
            ))}
          </View>
        </View>
        <View style={s.section}>
          <Text style={s.sectionTitle}>
            Current workload · all applications
          </Text>
          <View
            style={{ ...s.row, gap: 12, alignItems: 'stretch', marginTop: 8 }}
          >
            <View style={{ ...s.box, width: '49%' }}>
              <Text style={s.metricLabel}>Awaiting review over seven days</Text>
              <Text style={{ ...s.metricValue, fontSize: 18 }}>
                {count(r.workload.pendingOlderThanSevenDays)}
              </Text>
            </View>
            <View style={{ ...s.box, width: '49%' }}>
              <Text style={s.metricLabel}>
                Open vacancies with no lifetime applications
              </Text>
              <Text style={{ ...s.metricValue, fontSize: 18 }}>
                {count(r.workload.openVacanciesWithoutApplications)}
              </Text>
            </View>
          </View>
        </View>
        <View style={{ marginTop: 8 }}>
          <Text style={{ ...s.footnote, fontSize: 8 }}>
            Unique applicants count once per period. Registrations count
            existing accounts created then; deleted records cannot be
            reconstructed. Snapshots show current records.
          </Text>
          <Text style={{ ...s.footnote, fontSize: 8, marginTop: 3 }}>
            Reviews use logged staff status changes; first-review timing uses{' '}
            {count(r.reviews?.firstReviewSamples || 0)} recorded applications.
            Charts align by elapsed day or calendar week position. Activity
            changes do not demonstrate advertisement attribution.
          </Text>
        </View>
        <Footer page={2} report={report} />
      </Page>
    </Document>
  )
}

export async function downloadRecruitmentPdf(
  report: ApplicationAnalyticsSummary,
) {
  const assetRoot = window.location.origin
  registerReportFonts(assetRoot)
  const blob = await pdf(
    <RecruitmentReportDocument report={report} assetRoot={assetRoot} />,
  ).toBlob()
  saveDownloadedFile({ blob, filename: reportFilename(report, 'pdf') })
}
