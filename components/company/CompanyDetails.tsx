import type { CompanyDetails as Details, OrganizationHistory } from '@/types/organizations'
import { usePlatformSettings } from '@/components/PlatformSettingsProvider'
import { formatDateInTimeZone } from '@/utils/dateTime'
import styles from './Company.module.css'

export function CompanyDetails({ details }: { details: Details }) {
  return (
    <dl className={styles.detailGrid}>
      {(
        [
          ['Legal company name', details.legalName],
          ['CAC number', details.cacNumber || 'Internal organization'],
          ['Industry', details.industry],
          ['Company address', details.address],
          ['Company contact', details.contactName],
          ['Contact email', details.contactEmail],
          ['Telephone', details.contactPhone],
          ['Website', details.website || 'Not provided'],
          ['Description', details.description],
        ] as const
      ).map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
export function CompanyHistory({ history = [] }: { history?: OrganizationHistory[] }) {
  const { timeZone } = usePlatformSettings()
  return (
    <section className="mt-6" aria-label="Decision history">
      <h3 className={styles.heading}>History</h3>
      {history.length ? (
        <ol className={styles.history}>
          {history.map((event) => (
            <li key={event._id}>
              <span className="font-semibold">
                {event.action === 'note'
                  ? 'Internal review note'
                  : event.action.charAt(0).toUpperCase() + event.action.slice(1)}
              </span>
              <span className="ml-2 text-slate-600">
                {formatDateInTimeZone(event.createdAt, timeZone, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
                {event.actor?.name ? ` · ${event.actor.name}` : ''}
              </span>
              {event.reason ? <p className="mt-1 whitespace-pre-wrap">{event.reason}</p> : null}
              {event.note ? <p className="mt-1 whitespace-pre-wrap">{event.note}</p> : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.subtitle}>No decisions recorded yet.</p>
      )}
    </section>
  )
}
