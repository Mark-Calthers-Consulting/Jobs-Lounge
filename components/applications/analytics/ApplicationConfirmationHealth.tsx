'use client'

import { PiEnvelope, PiArrowsClockwise } from 'react-icons/pi'
import { useApplicationConfirmationHealth } from '@/hooks/useApplicationWorkspace'
import { action, InfoTip, panel, SectionHeading } from './AnalyticsUi'
import { count } from './reporting'

export default function ApplicationConfirmationHealth() {
  const query = useApplicationConfirmationHealth()
  return (
    <section
      aria-labelledby="confirmation-health-heading"
      className={panel}
      aria-busy={query.isFetching}
    >
      <SectionHeading
        id="confirmation-health-heading"
        title="Application confirmation emails"
        icon={PiEnvelope}
      >
        <button
          className={action}
          aria-label="Refresh confirmation email health"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <PiArrowsClockwise aria-hidden="true" />
        </button>
      </SectionHeading>
      {query.isPending ? (
        <p role="status" className="text-sm text-slate-500">
          Loading confirmation email health…
        </p>
      ) : query.isError ? (
        <p role="alert" className="text-sm text-red-700">
          Confirmation email health could not be loaded. Use Refresh to try
          again.
        </p>
      ) : query.data ? (
        <>
          <div className="mb-3 flex items-center gap-1 text-xs text-slate-500">
            Current retained records
            <InfoTip label="Confirmation email records">
              Not filtered by the recruitment reporting period. Sent means
              accepted by SMTP, not confirmed inbox delivery. Terminal records
              are retained for {query.data.retentionDays} days; unresolved
              messages remain until resolved.
            </InfoTip>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(['queued', 'sent', 'retrying', 'failed'] as const).map(
              (status) => (
                <div
                  key={status}
                  className="rounded-lg border border-slate-100 p-3"
                >
                  <dt className="text-sm capitalize text-slate-600">
                    {status}
                  </dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums">
                    {count(query.data![status])}
                  </dd>
                </div>
              ),
            )}
          </dl>
        </>
      ) : null}
    </section>
  )
}
