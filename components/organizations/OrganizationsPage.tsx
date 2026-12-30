'use client'
import { useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { organizationAction, organizationDetail, organizationList } from '@/api/organizations'
import { useUser } from '@/hooks/useUsers'
import { CompanyDetails, CompanyHistory } from '@/components/company/CompanyDetails'
import Modal from '@/components/Modal'
import type { CompanyOrganization, CompanyRequest } from '@/types/organizations'
import styles from '@/components/company/Company.module.css'

export default function OrganizationsPage() {
  const user = useUser().data!
  const parameters = useSearchParams()
  const cache = useQueryClient()
  const [tab, setTab] = useState<'requests' | 'companies'>('requests')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(parameters.get('request') || '')
  const [decision, setDecision] = useState<{
    action: 'approve' | 'reject' | 'suspend' | 'reactivate'
    id: string
    name: string
    revision: number
    mutationId: string
    tab: 'requests' | 'companies'
  } | null>(null)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const noteIdentity = useRef({ signature: '', mutationId: '' })
  const key = ['organizations', user._id]
  const list = useQuery({
    queryKey: [...key, tab, { search, status, page }],
    queryFn: () => organizationList(tab, { search, status, page, limit: 10 }),
    refetchInterval: 30000,
  })
  const detail = useQuery({
    queryKey: [...key, tab, selected],
    queryFn: () => organizationDetail(tab, selected),
    enabled: Boolean(selected),
    refetchInterval: 30000,
  })
  const action = useMutation({
    mutationFn: organizationAction,
    onSuccess: () => {
      setDecision(null)
      setReason('')
      setNote('')
      void cache.invalidateQueries({ queryKey: key })
      void cache.invalidateQueries({ queryKey: ['teamNotifications'] })
    },
  })
  const entity = detail.data
  const request = tab === 'requests' ? (entity as CompanyRequest | undefined) : undefined
  const company = tab === 'companies' ? (entity as CompanyOrganization | undefined) : undefined
  const changeTab = (next: 'requests' | 'companies') => {
    setTab(next)
    setStatus(next === 'requests' ? 'pending' : '')
    setPage(1)
    setSelected('')
    setNote('')
    action.reset()
  }
  const openDecision = (next: 'approve' | 'reject' | 'suspend' | 'reactivate') => {
    if (!entity) return
    action.reset()
    setReason('')
    setDecision({
      action: next,
      id: entity._id,
      name: entity.details.legalName,
      revision: entity.revision,
      mutationId: crypto.randomUUID(),
      tab,
    })
  }
  return (
    <div className="text-[#101a35] [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-[#184aa2] [&_input:focus-visible]:outline-2 [&_input:focus-visible]:outline-[#184aa2] [&_select:focus-visible]:outline-2 [&_select:focus-visible]:outline-[#184aa2]">
      <h1 className="text-2xl font-bold">Organizations</h1>
      <p className="mt-2 text-sm text-slate-600">
        Review company access requests and manage approved pilot companies.
      </p>
      <div className="mt-6 flex gap-3" role="group" aria-label="Organization directories">
        <button
          className={tab === 'requests' ? styles.button : styles.secondary}
          aria-pressed={tab === 'requests'}
          onClick={() => changeTab('requests')}
        >
          Requests
        </button>
        <button
          className={tab === 'companies' ? styles.button : styles.secondary}
          aria-pressed={tab === 'companies'}
          onClick={() => changeTab('companies')}
        >
          Companies
        </button>
      </div>
      <section
        className={styles.panel}
        aria-label={tab === 'requests' ? 'Company access requests' : 'Approved companies'}
      >
        <form
          className="mb-6 flex flex-wrap items-end gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            setSearch(String(new FormData(event.currentTarget).get('search') || '').trim())
            setPage(1)
          }}
        >
          <label className={`${styles.field} min-w-0 flex-1`}>
            Search company name
            <input
              name="search"
              type="search"
              maxLength={100}
              placeholder="Search legal company names"
            />
          </label>
          <label className={styles.field}>
            Status
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value)
                setPage(1)
              }}
            >
              <option value="">All statuses</option>
              {(tab === 'requests'
                ? ['pending', 'approved', 'rejected', 'withdrawn']
                : ['active', 'suspended']
              ).map((value) => (
                <option key={value} value={value}>
                  {value === 'pending'
                    ? 'Pending review'
                    : value.charAt(0).toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <button className={styles.button} type="submit">
            Search
          </button>
          <button
            className={styles.secondary}
            type="button"
            onClick={() => {
              void list.refetch()
              if (selected) void detail.refetch()
            }}
          >
            Refresh
          </button>
        </form>
        {list.isPending ? (
          <div role="status" className="space-y-4">
            <p>Loading organizations…</p>
            {[1, 2, 3].map((value) => (
              <div key={value} className="h-12 animate-pulse rounded bg-slate-100" />
            ))}
          </div>
        ) : list.isError ? (
          <p role="alert" className={`${styles.notice} ${styles.error}`}>
            {list.error.message}{' '}
            <button onClick={() => void list.refetch()} className="underline">
              Try again
            </button>
          </p>
        ) : list.data.items.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">
                  {tab === 'requests' ? 'Company registration requests' : 'Companies'}
                </caption>
                <thead>
                  <tr>
                    {['Company', tab === 'requests' ? 'Requester' : 'Access', 'Status', ''].map(
                      (title, index) => (
                        <th
                          key={index}
                          scope="col"
                          className="px-3 py-3 font-semibold text-slate-600"
                        >
                          {title || <span className="sr-only">Actions</span>}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {list.data.items.map((row) => (
                    <tr key={row._id} className="border-t border-slate-100">
                      <td className="px-3 py-4 font-semibold">
                        {row.details.legalName}
                        {'kind' in row && row.kind === 'internal' ? (
                          <span className="ml-2 rounded bg-slate-100 px-2 py-1 text-xs">
                            Protected MCC
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-4">
                        {'requester' in row
                          ? row.requester?.name || 'Unavailable account'
                          : 'access' in row && row.access === 'internal'
                            ? 'MCC internal'
                            : 'Free pilot'}
                      </td>
                      <td className="px-3 py-4">
                        {row.status === 'pending'
                          ? 'Pending review'
                          : row.status.charAt(0).toUpperCase() + row.status.slice(1)}
                      </td>
                      <td className="px-3 py-4">
                        <button
                          aria-label={`View ${row.details.legalName}`}
                          className="font-semibold text-[#003b6d] underline"
                          onClick={() => {
                            setSelected(row._id)
                            setNote('')
                            action.reset()
                          }}
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span>
                {list.data.total}{' '}
                {tab === 'requests'
                  ? list.data.total === 1
                    ? 'request'
                    : 'requests'
                  : list.data.total === 1
                    ? 'company'
                    : 'companies'}
              </span>
              <div className="flex items-center gap-3">
                <button
                  className={styles.secondary}
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </button>
                <span>
                  Page {page} of {Math.max(1, Math.ceil(list.data.total / 10))}
                </span>
                <button
                  className={styles.secondary}
                  disabled={page * 10 >= list.data.total}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className={styles.subtitle}>
            No {tab === 'requests' ? 'requests' : 'companies'} match these filters.
          </p>
        )}
      </section>
      {selected ? (
        <section className={styles.panel} aria-label="Organization details">
          <div className="flex flex-wrap justify-between gap-3">
            <h2 className={styles.heading}>Company details</h2>
            <button className={styles.secondary} onClick={() => setSelected('')}>
              Close details
            </button>
          </div>
          {detail.isPending ? (
            <p role="status" className={styles.subtitle}>
              Loading details…
            </p>
          ) : detail.isError ? (
            <p role="alert" className={`${styles.notice} ${styles.error}`}>
              {detail.error.message}{' '}
              <button className="underline" onClick={() => void detail.refetch()}>
                Try again
              </button>
            </p>
          ) : entity ? (
            <>
              <h3 className="mt-4 text-xl font-semibold">{entity.details.legalName}</h3>
              <p className={styles.notice}>
                Status: {entity.status === 'pending' ? 'Pending review' : entity.status}
                {request?.decisionReason
                  ? ` · ${request.decisionReason}`
                  : company?.statusReason
                    ? ` · ${company.statusReason}`
                    : ''}
              </p>
              <CompanyDetails details={entity.details} />
              {company?.kind === 'external' ? <Link className="my-6 inline-block font-semibold text-[#003b6d] underline" href={`/admin-center/organizations/${company._id}/jobs`}>View company vacancies (read only)</Link> : null}
              {company?.kind === 'external' ? <Link className="my-6 ml-4 inline-block font-semibold text-[#003b6d] underline" href={`/admin-center/organizations/${company._id}/applications`}>View company applicants (read only)</Link> : null}
              <p className="mt-4 text-sm text-slate-600">
                CAC information is submitted for manual review, not automatic verification. Approval
                grants free pilot access. Company workspaces and public recruitment are controlled separately in Settings.
              </p>
              {request?.requester ? (
                <p className="mt-4 text-sm">
                  Requester: {request.requester.name}{' '}
                  {request.requester.email ? `(${request.requester.email})` : ''}
                </p>
              ) : null}
              {company?.owner ? (
                <p className="mt-4 text-sm">
                  Owner: {company.owner.name} ({company.owner.email})
                </p>
              ) : null}
              <div className={styles.actions}>
                {request?.status === 'pending' ? (
                  <>
                    <button className={styles.button} onClick={() => openDecision('approve')}>
                      Approve company
                    </button>
                    <button className={styles.secondary} onClick={() => openDecision('reject')}>
                      Reject request
                    </button>
                  </>
                ) : company?.kind === 'external' ? (
                  <button
                    className={styles.secondary}
                    onClick={() =>
                      openDecision(company.status === 'active' ? 'suspend' : 'reactivate')
                    }
                  >
                    {company.status === 'active'
                      ? 'Suspend company access'
                      : 'Reactivate company access'}
                  </button>
                ) : null}
              </div>
              {company?.kind === 'internal' ? (
                <p className={styles.notice}>
                  MCC is a protected internal organization. External-company lifecycle controls do
                  not apply.
                </p>
              ) : (
                <form
                  className={styles.form}
                  onSubmit={(event) => {
                    event.preventDefault()
                    const body = { note: note.trim(), revision: entity.revision }
                    const signature = JSON.stringify({ id: entity._id, tab, ...body })
                    if (noteIdentity.current.signature !== signature)
                      noteIdentity.current = { signature, mutationId: crypto.randomUUID() }
                    action.mutate({
                      tab,
                      id: entity._id,
                      action: 'notes',
                      ...body,
                      mutationId: noteIdentity.current.mutationId,
                    })
                  }}
                >
                  <label className={styles.field}>
                    Internal review note
                    <textarea
                      required
                      minLength={3}
                      maxLength={2000}
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      aria-describedby="organization-note-help"
                    />
                  </label>
                  <p id="organization-note-help" className="text-sm text-slate-600">
                    Visible to MCC reviewers only. This is separate from the explanation sent to a
                    company.
                  </p>
                  <button
                    type="submit"
                    className={`${styles.secondary} w-fit`}
                    disabled={action.isPending}
                  >
                    {action.isPending ? 'Saving…' : 'Add internal note'}
                  </button>
                </form>
              )}
              {action.isError && !decision ? (
                <p role="alert" className={`${styles.notice} ${styles.error}`}>
                  {action.error.message}
                </p>
              ) : null}
              <CompanyHistory history={entity.history} />
            </>
          ) : null}
        </section>
      ) : null}
      <Modal
        isOpen={Boolean(decision)}
        size="compact"
        title={
          decision?.action === 'approve'
            ? 'Approve company access?'
            : decision?.action === 'reject'
              ? 'Reject company request?'
              : decision?.action === 'suspend'
                ? 'Suspend company access?'
                : 'Reactivate company access?'
        }
        actionLabel={action.isPending ? 'Saving decision…' : 'Confirm decision'}
        disabled={action.isPending}
        actionDisabled={decision?.action !== 'approve' && reason.trim().length < 3}
        onClose={() => setDecision(null)}
        onSubmit={() => {
          if (!decision) return
          action.mutate({
            tab: decision.tab,
            id: decision.id,
            action: decision.action,
            revision: decision.revision,
            mutationId: decision.mutationId,
            ...(decision.action !== 'approve' ? { reason: reason.trim() } : {}),
          })
        }}
        body={
          <div>
            <p className="mb-3 break-words font-semibold">{decision?.name}</p>
            <p>
              {decision?.action === 'approve'
                ? 'Approve these company details and create one owner membership. Free pilot access has no automatic expiry. Workspace and public recruitment availability are controlled separately.'
                : decision?.action === 'suspend' ? 'This hides the company’s jobs, stops applications and blocks owner workspace access. Records and job statuses are retained. This explanation is visible to the owner; their candidate account is unchanged.' : decision?.action === 'reactivate' ? 'Workspace access returns when enabled. Existing Open vacancies resume publicly only when both recruitment switches permit it. Drafts, closed and archived jobs stay private. This explanation is visible to the owner.' : 'This explanation is visible to the company owner. Their separate candidate account will remain unchanged.'}
            </p>
            {decision?.action !== 'approve' ? (
              <label className="mt-4 grid gap-2">
                Reason (required)
                <textarea
                  className="rounded border border-slate-500 bg-white p-3 text-slate-950 focus-visible:outline-2 focus-visible:outline-blue-500"
                  required
                  minLength={3}
                  maxLength={500}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>
            ) : null}
            {action.isError ? (
              <p role="alert" className="mt-3">
                {action.error.message}
              </p>
            ) : null}
          </div>
        }
      />
    </div>
  )
}
