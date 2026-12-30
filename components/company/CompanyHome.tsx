'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  companyBootstrap,
  companyDetails,
  companyRequest,
  companyRequests,
  withdrawCompany,
} from '@/api/organizations'
import { requestEmailVerification } from '@/api/auth'
import { useUser } from '@/hooks/useUsers'
import Modal from '@/components/Modal'
import CompanyRequestForm from './CompanyRequestForm'
import { CompanyDetails, CompanyHistory } from './CompanyDetails'
import type { CompanyRequest } from '@/types/organizations'
import styles from './Company.module.css'

export default function CompanyHome() {
  const user = useUser().data!
  const cache = useQueryClient()
  const key = ['company', user._id]
  const [companyId, setCompanyId] = useState('')
  const [requestId, setRequestId] = useState('')
  const [page, setPage] = useState(1)
  const [draft, setDraft] = useState<{ previous?: CompanyRequest } | null>(null)
  const [withdrawal, setWithdrawal] = useState<{
    request: CompanyRequest
    mutationId: string
  } | null>(null)
  const bootstrap = useQuery({
    queryKey: [...key, 'bootstrap'],
    queryFn: companyBootstrap,
    refetchInterval: 30000,
  })
  const requests = useQuery({
    queryKey: [...key, 'requests', page],
    queryFn: () => companyRequests({ page, limit: 5 }),
    refetchInterval: 30000,
  })
  const selectedId = companyId || bootstrap.data?.organizations[0]?._id || ''
  const company = useQuery({
    queryKey: [...key, 'organization', selectedId],
    queryFn: () => companyDetails(selectedId),
    enabled: Boolean(selectedId),
    refetchInterval: 30000,
  })
  const selectedRequest = useQuery({
    queryKey: [...key, 'request', requestId],
    queryFn: () => companyRequest(requestId),
    enabled: Boolean(requestId),
    refetchInterval: 30000,
  })
  const invalidate = () => {
    void cache.invalidateQueries({ queryKey: key })
    void cache.invalidateQueries({ queryKey: ['me'] })
  }
  const verification = useMutation({
    mutationFn: () => requestEmailVerification({ area: 'company' }),
  })
  const withdraw = useMutation({
    mutationFn: withdrawCompany,
    onSuccess: () => {
      setWithdrawal(null)
      invalidate()
    },
  })
  if (bootstrap.isPending)
    return (
      <div className={styles.panel} role="status">
        <div className="h-8 w-56 animate-pulse rounded bg-slate-100" />
        <p className={styles.subtitle}>Loading company access…</p>
      </div>
    )
  if (bootstrap.isError)
    return (
      <div role="alert" className={`${styles.notice} ${styles.error}`}>
        Unable to load your company access.{' '}
        <button type="button" onClick={() => void bootstrap.refetch()} className="underline">
          Try again
        </button>
      </div>
    )
  const data = bootstrap.data
  const pending = data.pendingRequest
  return (
    <>
      <h1 className={styles.title}>Your company access</h1>
      <p className={styles.subtitle}>
        Manage company access requests and view your approved companies.
      </p>
      <div className={styles.notice}>
        Free pilot · No automatic expiry. {data.jobsEnabled ? data.publishingEnabled ? 'Create vacancies, publish jobs and review applications in your company workspace.' : 'Manage private drafts and review applications. Public company recruitment is paused.' : 'Company job workspaces are paused.'} Employee invitations are not available yet.
      </div>
      {!data.emailVerified ? (
        <section className={styles.panel}>
          <h2 className={styles.heading}>Verify your email first</h2>
          <p className={styles.subtitle}>
            Open the verification email sent to {data.contactEmail}, then refresh this page to
            complete your company request.
          </p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              disabled={verification.isPending}
              onClick={() => verification.mutate()}
            >
              {verification.isPending ? 'Sending link…' : 'Send verification link'}
            </button>
            <button type="button" className={styles.secondary} onClick={invalidate}>
              I have verified my email
            </button>
          </div>
          {verification.isSuccess ? (
            <p role="status" className={styles.notice}>
              {verification.data}
            </p>
          ) : null}
          {verification.isError ? (
            <p role="alert" className={`${styles.notice} ${styles.error}`}>
              {verification.error.message}
            </p>
          ) : null}
        </section>
      ) : null}
      {!data.registrationEnabled ? (
        <p className={styles.notice} role="status">
          New company requests are currently paused. Existing requests remain under review and
          approved companies can still sign in.
        </p>
      ) : null}
      {pending ? (
        <section className={styles.panel} aria-label="Pending company request">
          <h2 className={styles.heading}>{pending.details.legalName} · Pending review</h2>
          <p className={styles.subtitle}>
            MCC will review your company information. We will email you when a decision is made.
          </p>
          <div className={styles.actions}>
            <button className={styles.secondary} onClick={() => setRequestId(pending._id)}>
              View submitted details
            </button>
            <button
              className={styles.secondary}
              onClick={() => {
                withdraw.reset()
                setWithdrawal({ request: pending, mutationId: crypto.randomUUID() })
              }}
            >
              Withdraw request
            </button>
          </div>
        </section>
      ) : data.emailVerified && data.registrationEnabled && !draft ? (
        <div className={styles.actions}>
          <button className={styles.button} onClick={() => setDraft({})}>
            {data.organizations.length
              ? 'Request access for another company'
              : 'Complete company request'}
          </button>
        </div>
      ) : null}
      {draft && !pending && data.emailVerified && data.registrationEnabled ? (
        <CompanyRequestForm
          key={draft.previous?._id || 'new'}
          user={user}
          previous={draft.previous}
          onSuccess={() => {
            setDraft(null)
            setPage(1)
            invalidate()
          }}
          onCancel={() => setDraft(null)}
        />
      ) : null}
      {data.organizations.length ? (
        <section className={styles.panel} aria-label="Company overview">
          <h2 className={styles.heading}>Company overview</h2>
          {data.organizations.length > 1 ? (
            <label className={`${styles.field} mt-4`}>
              Choose company
              <select value={selectedId} onChange={(event) => setCompanyId(event.target.value)}>
                {data.organizations.map((row) => (
                  <option key={row._id} value={row._id}>
                    {row.details.legalName}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {company.isPending ? (
            <p role="status" className={styles.subtitle}>
              Loading company details…
            </p>
          ) : company.isError ? (
            <p role="alert" className={`${styles.notice} ${styles.error}`}>
              Unable to load this company.{' '}
              <button type="button" onClick={() => void company.refetch()} className="underline">
                Try again
              </button>
            </p>
          ) : company.data ? (
            <>
              <h3 className="mt-4 text-lg font-semibold">{company.data.details.legalName}</h3>
              {data.jobsEnabled && company.data.status === 'active' ? <Link className={`${styles.button} mt-4`} href={`/company/${company.data._id}`}>Open company workspace</Link> : null}
              <p
                className={`${styles.notice} ${company.data.status === 'suspended' ? styles.error : ''}`}
              >
                {company.data.status === 'active'
                  ? data.jobsEnabled ? 'Approved · Free pilot access. Prepare private vacancy drafts in your company workspace.' : 'Approved · Free pilot access. Company job workspaces are not available yet.'
                  : `Access suspended. ${company.data.statusReason || 'Contact MCC for the explanation.'} Your separate candidate account is unaffected.`}
              </p>
              <CompanyDetails details={company.data.details} />
              <CompanyHistory history={company.data.history} />
            </>
          ) : null}
        </section>
      ) : null}
      <section className={styles.panel} aria-label="Company request history">
        <h2 className={styles.heading}>Your requests</h2>
        {requests.isPending ? (
          <p role="status" className={styles.subtitle}>
            Loading requests…
          </p>
        ) : requests.isError ? (
          <p role="alert" className={styles.notice}>
            Unable to load request history.{' '}
            <button onClick={() => void requests.refetch()} className="underline">
              Try again
            </button>
          </p>
        ) : requests.data?.items.length ? (
          <>
            <ul className={styles.history}>
              {requests.data.items.map((row) => (
                <li key={row._id} className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{row.details.legalName}</p>
                    <p className="text-sm capitalize text-slate-600">
                      {row.status === 'pending' ? 'Pending review' : row.status}
                    </p>
                    {row.decisionReason ? (
                      <p className="mt-1 text-sm">{row.decisionReason}</p>
                    ) : null}
                  </div>
                  <div className={styles.actions}>
                    <button className={styles.secondary} onClick={() => setRequestId(row._id)}>
                      View request
                    </button>
                    {['rejected', 'withdrawn'].includes(row.status) &&
                    !pending &&
                    data.registrationEnabled &&
                    data.emailVerified ? (
                      <button
                        className={styles.secondary}
                        onClick={() => {
                          setDraft({ previous: row })
                          window.scrollTo({ top: 0, behavior: 'instant' })
                        }}
                      >
                        Revise request
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            <div className={styles.actions}>
              <button
                className={styles.secondary}
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>
              <span className="text-sm">
                Page {page} of {Math.max(1, Math.ceil(requests.data.total / 5))}
              </span>
              <button
                className={styles.secondary}
                disabled={page * 5 >= requests.data.total}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          </>
        ) : (
          <p className={styles.subtitle}>
            No company requests yet. Verify your email and complete the company form to get started.
          </p>
        )}
      </section>
      {requestId ? (
        <section className={styles.panel} aria-label="Submitted request details">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className={styles.heading}>Submitted request</h2>
            <button className={styles.secondary} onClick={() => setRequestId('')}>
              Close details
            </button>
          </div>
          {selectedRequest.isPending ? (
            <p role="status" className={styles.subtitle}>
              Loading submitted details…
            </p>
          ) : selectedRequest.isError ? (
            <p role="alert" className={`${styles.notice} ${styles.error}`}>
              {selectedRequest.error.message}
            </p>
          ) : selectedRequest.data ? (
            <>
              <p className={styles.notice}>
                Status:{' '}
                {selectedRequest.data.status === 'pending'
                  ? 'Pending review'
                  : selectedRequest.data.status}
                {selectedRequest.data.decisionReason
                  ? ` · ${selectedRequest.data.decisionReason}`
                  : ''}
              </p>
              <CompanyDetails details={selectedRequest.data.details} />
              <CompanyHistory history={selectedRequest.data.history} />
            </>
          ) : null}
        </section>
      ) : null}
      <Modal
        isOpen={Boolean(withdrawal)}
        size="compact"
        title="Withdraw company request?"
        actionLabel={withdraw.isPending ? 'Withdrawing…' : 'Withdraw request'}
        disabled={withdraw.isPending}
        onClose={() => setWithdrawal(null)}
        onSubmit={() => {
          if (withdrawal)
            withdraw.mutate({
              id: withdrawal.request._id,
              revision: withdrawal.request.revision,
              mutationId: withdrawal.mutationId,
            })
        }}
        body={
          <div>
            <p>
              MCC will no longer review this attempt. You can submit a corrected request afterwards;
              this attempt stays in your history.
            </p>
            {withdraw.isError ? (
              <p role="alert" className="mt-3">
                {withdraw.error.message}
              </p>
            ) : null}
          </div>
        }
      />
    </>
  )
}
