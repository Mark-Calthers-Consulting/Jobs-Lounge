import {
  act,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ApplicationAnalyticsSummary from './ApplicationAnalyticsSummary'
import AnalyticsPageClient from './AnalyticsPageClient'
import { recruitmentReport } from '@/test/fixtures/recruitmentReport'

const {
  useAnalytics,
  useVacancies,
  useConfirmations,
  downloadCsv,
  saveFile,
  downloadPdf,
} = vi.hoisted(() => ({
  useAnalytics: vi.fn(),
  useVacancies: vi.fn(),
  useConfirmations: vi.fn(),
  downloadCsv: vi.fn(),
  saveFile: vi.fn(),
  downloadPdf: vi.fn(),
}))
vi.mock('@/hooks/useApplicationWorkspace', () => ({
  useApplicationAnalyticsSummary: useAnalytics,
  useVacancyAnalytics: useVacancies,
  useApplicationConfirmationHealth: useConfirmations,
}))
vi.mock('@/api/applicationWorkspace', () => ({
  downloadRecruitmentAnalytics: downloadCsv,
  saveDownloadedFile: saveFile,
}))
vi.mock('@/components/team-emails/EmailAnalytics', () => ({
  default: () => <div>Email delivery reports</div>,
}))
vi.mock('./analytics/RecruitmentPdf', () => ({
  downloadRecruitmentPdf: downloadPdf,
}))
const report = recruitmentReport()
const fixed = {
  preset: 'custom',
  from: report.recruitment.period.fromDate,
  to: report.recruitment.period.throughDate,
  comparison: 'custom',
  compareFrom: report.recruitment.period.previousFromDate,
  compareTo: report.recruitment.period.previousThroughDate,
}
const openExport = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Export' }))

const captureLayout = async (name: string) => {
  if (!process.env.REPORT_ARTIFACT_DIR) return
  await act(async () => {
    const { mkdir, writeFile } = await import('node:fs/promises')
    const path = await import('node:path')
    await mkdir(process.env.REPORT_ARTIFACT_DIR!, { recursive: true })
    await writeFile(
      path.join(process.env.REPORT_ARTIFACT_DIR!, `${name}.html`),
      document.body.innerHTML,
    )
  })
}

describe('Super-admin recruitment reporting', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAnalytics.mockReturnValue({
      data: report,
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    })
    useVacancies.mockReturnValue({
      data: {
        data: [
          {
            ...report.recruitment.topVacancies[0],
            applications: 9,
            previous: 3,
            comparison: {
              current: 9,
              previous: 3,
              change: 6,
              percentageChange: 200,
            },
            reviews: {
              current: 12,
              previous: 8,
              change: 4,
              percentageChange: 50,
            },
            currentStages: {
              pending: 3,
              reviewed: 6,
              shortlisted: 0,
              hired: 0,
              rejected: 0,
            },
          },
          {
            ...report.recruitment.topVacancies[1],
            applications: 0,
            previous: 2,
            comparison: {
              current: 0,
              previous: 2,
              change: -2,
              percentageChange: -100,
            },
            reviews: {
              current: 0,
              previous: 0,
              change: 0,
              percentageChange: null,
            },
            currentStages: {
              pending: 0,
              reviewed: 0,
              shortlisted: 0,
              hired: 0,
              rejected: 0,
            },
          },
        ],
        pagination: {
          page: 1,
          limit: 5,
          total: 23,
          totalPages: 5,
          hasPreviousPage: false,
          hasNextPage: true,
        },
      },
      isPending: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    })
    useConfirmations.mockReturnValue({
      data: report.confirmations,
      isPending: false,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
    })
    downloadCsv.mockResolvedValue({
      blob: new Blob(['csv']),
      filename: 'report.csv',
    })
    downloadPdf.mockResolvedValue(undefined)
  })

  it('organizes five sections with distinct received, reviewed and snapshot figures', async () => {
    render(<ApplicationAnalyticsSummary />)
    for (const name of [
      'Application activity',
      'Application reviews',
      'Vacancy performance',
      'Needs attention',
      'Platform overview',
    ])
      expect(screen.getByRole('heading', { name })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Applications over time' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Registrations over time' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Received this period')).toBeInTheDocument()
    expect(screen.getByText('Received earlier')).toBeInTheDocument()
    expect(screen.getByText('2.4 days')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Application totals' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Completed profiles')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Operations analyst' }),
    ).toHaveAttribute('href', '/admin-center/applications/jobs/job-0')
    expect(
      screen.queryByRole('link', { name: 'Vacancy unavailable' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Open vacancies without applications/ }),
    ).toHaveAttribute('href', '/admin-center/applications/by-vacancy?view=open')
    expect(
      screen.getByRole('link', { name: /Awaiting review for over 7 days/ }),
    ).toHaveAttribute(
      'href',
      '/admin-center/applications/inbox?status=pending&sort=oldest',
    )
    expect(
      screen.queryByText('Application confirmation emails'),
    ).not.toBeInTheDocument()
    await captureLayout('analytics-default')
  })

  it('provides chart alternatives, exact daily tables and keyboard-accessible definitions', () => {
    render(<ApplicationAnalyticsSummary />)
    expect(
      screen.getByRole('img', {
        name: /Applications over time: selected and comparison periods/,
      }),
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getAllByText(/View daily breakdown/, { selector: 'summary' })[0],
    )
    const table = screen.getByRole('table', {
      name: 'Applications over time daily data',
    })
    expect(within(table).getAllByRole('row')).toHaveLength(31)
    expect(
      within(table).getByRole('columnheader', { name: 'Comparison date' }),
    ).toBeInTheDocument()
    const info = screen.getByRole('button', {
      name: 'About Applications reviewed',
    })
    fireEvent.focus(info)
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Each application is counted once per period',
    )
    fireEvent.keyDown(info, { key: 'Escape' })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('applies quick presets and reporting weeks immediately; custom dates require Apply', () => {
    render(<ApplicationAnalyticsSummary />)
    fireEvent.click(screen.getByRole('button', { name: 'Last 7 days' }))
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'last7',
      includeToday: true,
    })
    expect(screen.getByRole('button', { name: 'Last 7 days' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.change(screen.getByLabelText('Reporting week'), {
      target: { value: 'this-reporting-week' },
    })
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'this-reporting-week',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Custom range' }))
    expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled()
    expect(screen.getByText(/Apply your chosen period/)).toBeInTheDocument()
    fireEvent.submit(
      screen.getByRole('button', { name: 'Apply period' }).closest('form')!,
    )
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'custom',
      from: fixed.from,
      to: fixed.to,
    })
  })

  it('validates custom dates and form submission', () => {
    render(<ApplicationAnalyticsSummary />)
    fireEvent.click(screen.getByRole('button', { name: 'Custom range' }))
    fireEvent.change(screen.getByLabelText('From'), {
      target: { value: '2026-01-03' },
    })
    fireEvent.change(screen.getByLabelText('Through'), {
      target: { value: '2026-01-01' },
    })
    fireEvent.submit(
      screen.getByRole('button', { name: 'Apply period' }).closest('form')!,
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/up to 366 days/)
    fireEvent.change(screen.getByLabelText('Through'), {
      target: { value: '2026-01-31' },
    })
    fireEvent.submit(
      screen.getByRole('button', { name: 'Apply period' }).closest('form')!,
    )
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'custom',
      from: '2026-01-03',
      to: '2026-01-31',
    })
  })

  it('selects a specific day and browses adjacent days without enabling future navigation', () => {
    render(<ApplicationAnalyticsSummary />)
    fireEvent.click(screen.getByRole('button', { name: 'Specific day' }))
    const date = screen.getByLabelText('Selected day')
    fireEvent.change(date, { target: { value: '2026-11-12' } })
    expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled()
    fireEvent.submit(
      screen.getByRole('button', { name: 'Apply period' }).closest('form')!,
    )
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'custom',
      from: '2026-11-12',
      to: '2026-11-12',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }))
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'custom',
      from: '2026-11-11',
      to: '2026-11-11',
    })
    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'custom',
      from: '2026-11-12',
      to: '2026-11-12',
    })
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: report.timeZone,
    }).format(new Date())
    expect(date).toHaveAttribute('max', today)
    fireEvent.change(date, { target: { value: today } })
    expect(screen.getByRole('button', { name: 'Next day' })).toBeDisabled()
  })

  it('offers the same day, range and preset choices through the compact mobile selector', () => {
    render(<ApplicationAnalyticsSummary />)
    const selector = screen.getByLabelText('Selected reporting period')
    fireEvent.change(selector, { target: { value: 'specific-day' } })
    expect(screen.getByLabelText('Selected day')).toBeInTheDocument()
    fireEvent.change(selector, { target: { value: 'custom' } })
    expect(screen.getByLabelText('From')).toBeInTheDocument()
    fireEvent.change(selector, { target: { value: 'last7' } })
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'last7',
      includeToday: true,
    })
    fireEvent.change(selector, { target: { value: 'today' } })
    expect(useAnalytics).toHaveBeenLastCalledWith({ preset: 'today' })
  })

  it('applies both ranges together and preserves custom comparison dates across presets and refreshes', async () => {
    render(<ApplicationAnalyticsSummary />)
    fireEvent.change(screen.getByLabelText('Compare with'), {
      target: { value: 'custom' },
    })
    fireEvent.change(screen.getByLabelText('Comparison from'), {
      target: { value: '2026-10-01' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Last 7 days' }))
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'last30',
      includeToday: true,
    })
    fireEvent.change(screen.getByLabelText('Comparison through'), {
      target: { value: '2026-10-31' },
    })
    fireEvent.submit(
      screen.getByRole('button', { name: 'Apply period' }).closest('form')!,
    )
    const compare = {
      comparison: 'custom',
      compareFrom: '2026-10-01',
      compareTo: '2026-10-31',
    }
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'last7',
      includeToday: true,
      ...compare,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'today',
      ...compare,
    })
    fireEvent.change(screen.getByLabelText('Comparison through'), {
      target: { value: '' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Refresh application analytics' }),
    )
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'today',
      ...compare,
    })
    expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled()
    fireEvent.submit(
      screen.getByRole('button', { name: 'Apply period' }).closest('form')!,
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/valid date range/)
    fireEvent.change(screen.getByLabelText('Compare with'), {
      target: { value: 'previous' },
    })
    fireEvent.submit(
      screen.getByRole('button', { name: 'Apply period' }).closest('form')!,
    )
    expect(useAnalytics).toHaveBeenLastCalledWith({ preset: 'today' })
  }, 15000)

  it('shows unequal, overlapping and comparison-today notices and exports both resolved ranges', async () => {
    const custom = recruitmentReport({ days: 1, comparisonDays: 7 })
    custom.recruitment.period.overlapping = true
    custom.recruitment.period.previousIncomplete = true
    useAnalytics.mockReturnValue({
      data: custom,
      isLoading: false,
      isFetching: false,
      isError: false,
    })
    render(<ApplicationAnalyticsSummary />)
    expect(screen.getByText(/different lengths/)).toBeInTheDocument()
    expect(screen.getByText(/These periods overlap/)).toBeInTheDocument()
    expect(
      screen.getByText(/Today is still in progress in the comparison period/),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/Per day:/)).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Specific day' }))
    fireEvent.change(screen.getByLabelText('Compare with'), {
      target: { value: 'custom' },
    })
    await captureLayout('analytics-single-day')
    fireEvent.click(screen.getByRole('button', { name: 'Custom range' }))
    await captureLayout('analytics-custom-comparison')
    fireEvent.submit(
      screen.getByRole('button', { name: 'Apply period' }).closest('form')!,
    )
    fireEvent.click(
      screen.getAllByText(/View daily breakdown/, { selector: 'summary' })[0],
    )
    const table = screen.getByRole('table', {
      name: 'Applications over time daily data',
    })
    expect(within(table).getAllByRole('row')).toHaveLength(8)
    expect(within(table).getAllByRole('row')[7]).toHaveTextContent('—')
    openExport()
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    await waitFor(() =>
      expect(downloadCsv).toHaveBeenCalledWith({
        preset: 'custom',
        from: custom.recruitment.period.fromDate,
        to: custom.recruitment.period.throughDate,
        comparison: 'custom',
        compareFrom: custom.recruitment.period.previousFromDate,
        compareTo: custom.recruitment.period.previousThroughDate,
      }),
    )
  })

  it('includes today by default and remembers the preference across presets', () => {
    render(<ApplicationAnalyticsSummary />)
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'last30',
      includeToday: true,
    })
    expect(
      screen.getByRole('checkbox', { name: 'Include today' }),
    ).toBeChecked()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Include today' }))
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'last30',
      includeToday: false,
    })
    expect(
      screen.getByText('Completed calendar days only, ending yesterday.'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Last 7 days' }))
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'last7',
      includeToday: false,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(useAnalytics).toHaveBeenLastCalledWith({ preset: 'today' })
    expect(
      screen.queryByRole('checkbox', { name: 'Include today' }),
    ).not.toBeInTheDocument()
    expect(screen.getByText(/Today from midnight/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Last 90 days' }))
    expect(
      screen.getByRole('checkbox', { name: 'Include today' }),
    ).not.toBeChecked()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Include today' }))
    expect(useAnalytics).toHaveBeenLastCalledWith({
      preset: 'last90',
      includeToday: true,
    })
  })

  it('keeps calendar totals independent and displays their dates and Monday week convention', () => {
    render(<ApplicationAnalyticsSummary />)
    const overview = screen
      .getByRole('heading', { name: 'Platform overview' })
      .closest('section')!
    expect(
      within(overview).getByText(/not affected by the date filter/),
    ).toBeInTheDocument()
    expect(
      within(overview).getByText('This week · Mon–Sun'),
    ).toBeInTheDocument()
    expect(
      within(overview).getByText('21 Sept – 27 Sept · so far'),
    ).toBeInTheDocument()
    expect(within(overview).getByText('27 Sept · so far')).toBeInTheDocument()
    expect(
      within(overview).getByText('1 Sept – 27 Sept · so far'),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(
      within(overview).getByText('This week · Mon–Sun'),
    ).toBeInTheDocument()
    expect(
      within(overview).getByText(String(report.applications.week)),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('option', { name: 'This reporting week · Fri–Thu' }),
    ).toBeInTheDocument()
  })

  it('searches, sorts and paginates five-row vacancy results without changing the reporting dates', async () => {
    render(<ApplicationAnalyticsSummary />)
    expect(screen.getByText('1–5 of 23 vacancies')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next vacancies' }))
    expect(useVacancies).toHaveBeenLastCalledWith(
      fixed,
      2,
      { search: undefined, sort: 'applications' },
      report.generatedAt,
    )
    fireEvent.change(screen.getByLabelText('Search vacancy performance'), {
      target: { value: 'Sales' },
    })
    await waitFor(() =>
      expect(useVacancies).toHaveBeenLastCalledWith(
        fixed,
        1,
        { search: 'Sales', sort: 'applications' },
        report.generatedAt,
      ),
    )
    fireEvent.change(screen.getByLabelText('Sort vacancy performance'), {
      target: { value: 'reviewed' },
    })
    expect(useVacancies).toHaveBeenLastCalledWith(
      fixed,
      1,
      { search: 'Sales', sort: 'reviewed' },
      report.generatedAt,
    )
  })

  it('expands status counts of received applications without treating them as reviews performed', () => {
    render(<ApplicationAnalyticsSummary />)
    const button = screen.getByRole('button', {
      name: 'Status breakdown for Operations analyst',
    })
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const breakdown = document.getElementById('vacancy-status-job-0')!
    expect(within(breakdown).getByText('Awaiting review')).toBeInTheDocument()
    expect(within(breakdown).getByText('3')).toBeInTheDocument()
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('consolidates PDF/CSV exports and closes the dropdown with Escape', async () => {
    render(<ApplicationAnalyticsSummary />)
    expect(
      screen.queryByRole('button', { name: 'Download PDF' }),
    ).not.toBeInTheDocument()
    openExport()
    expect(screen.getByRole('button', { name: 'Export' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    fireEvent.keyDown(screen.getByRole('button', { name: 'Download PDF' }), {
      key: 'Escape',
    })
    expect(
      screen.queryByRole('button', { name: 'Download PDF' }),
    ).not.toBeInTheDocument()
    openExport()
    fireEvent.click(screen.getByRole('button', { name: 'Download PDF' }))
    await waitFor(() => expect(downloadPdf).toHaveBeenCalledWith(report))
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Export' })).toBeEnabled(),
    )
    openExport()
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    await waitFor(() => expect(downloadCsv).toHaveBeenCalledWith(fixed))
    await waitFor(() => expect(saveFile).toHaveBeenCalled())
  }, 15000)

  it('keeps the report after export failure', async () => {
    downloadPdf.mockRejectedValue(
      new Error('PDF assets unavailable. Please try again.'),
    )
    render(<ApplicationAnalyticsSummary />)
    openExport()
    fireEvent.click(screen.getByRole('button', { name: 'Download PDF' }))
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'PDF assets unavailable',
      ),
    )
    expect(screen.getByRole('button', { name: 'Export' })).toBeEnabled()
    expect(
      screen.getByRole('heading', { name: 'Application activity' }),
    ).toBeInTheDocument()
  })

  it('handles empty and zero-baseline data without invented percentages', () => {
    useAnalytics.mockReturnValue({
      data: recruitmentReport({ empty: true }),
      isLoading: false,
      isError: false,
    })
    useVacancies.mockReturnValue({
      data: { data: [], pagination: { total: 0, totalPages: 0 } },
      isPending: false,
      isError: false,
    })
    render(<ApplicationAnalyticsSummary />)
    expect(screen.getAllByText('No comparison activity')).toHaveLength(7)
    expect(screen.getAllByText('No activity in either period.')).toHaveLength(2)
    expect(
      screen.getByText('No applications or recorded reviews in either period.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Infinity|NaN/)).not.toBeInTheDocument()
  })

  it('labels incomplete periods and keeps confirmation health on the Emails tab only', () => {
    useAnalytics.mockReturnValue({
      data: {
        ...report,
        recruitment: {
          ...report.recruitment,
          period: { ...report.recruitment.period, incomplete: true },
        },
      },
      isLoading: false,
      isError: false,
    })
    render(<AnalyticsPageClient />)
    expect(screen.getByText(/Today is still in progress/)).toBeInTheDocument()
    expect(useConfirmations).not.toHaveBeenCalled()
    const emails = screen.getByRole('tab', { name: 'Emails' })
    fireEvent.click(emails)
    expect(emails).toHaveAttribute('aria-selected', 'true')
    expect(
      screen.getByRole('heading', { name: 'Application confirmation emails' }),
    ).toBeInTheDocument()
    fireEvent.focus(
      screen.getByRole('button', { name: 'About Confirmation email records' }),
    )
    expect(screen.getByRole('tooltip')).toHaveTextContent(
      'Sent means accepted by SMTP',
    )
    expect(
      screen.queryByRole('heading', { name: 'Application reviews' }),
    ).not.toBeInTheDocument()
  })

  it('disables exports while loading, refreshing or failed', () => {
    useAnalytics.mockReturnValue({ isLoading: true, isFetching: true })
    const view = render(<ApplicationAnalyticsSummary />)
    expect(
      screen.getByRole('status', { name: 'Loading application analytics' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled()
    useAnalytics.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: vi.fn(),
    })
    view.rerender(<ApplicationAnalyticsSummary />)
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Application analytics could not be loaded',
    )
    expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled()
  })
})
