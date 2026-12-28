'use client'
import { useRef } from 'react'
import { useMutation } from '@tanstack/react-query'
import { submitCompany } from '@/api/organizations'
import type { User } from '@/types/types'
import type { CompanyRequest } from '@/types/organizations'
import styles from './Company.module.css'

export default function CompanyRequestForm({
  user,
  previous,
  onSuccess,
  onCancel,
}: {
  user: User
  previous?: CompanyRequest
  onSuccess: () => void
  onCancel: () => void
}) {
  const identity = useRef({ signature: '', mutationId: '' })
  const mutation = useMutation({ mutationFn: submitCompany, onSuccess })
  const values = previous?.details
  return (
    <section className={styles.panel} aria-labelledby="company-request-title">
      <h2 id="company-request-title" className={styles.heading}>
        {previous ? 'Revise company request' : 'Your company details'}
      </h2>
      <p className={styles.subtitle}>
        MCC reviews the information manually. A CAC number is not an automatic verification or a
        public verified badge.
      </p>
      <form
        className={styles.form}
        aria-busy={mutation.isPending}
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const text = (key: string) => String(form.get(key) || '').trim()
          const company = {
            legalName: text('legalName'),
            cacNumber: text('cacNumber'),
            industry: text('industry'),
            address: text('address'),
            description: text('description'),
            contactName: text('contactName'),
            contactPhone: text('contactPhone'),
            website: text('website'),
            authorizedRepresentative: form.get('authorizedRepresentative') === 'on',
          }
          const signature = JSON.stringify({ company, previousAttempt: previous?._id })
          if (identity.current.signature !== signature)
            identity.current = { signature, mutationId: crypto.randomUUID() }
          mutation.mutate({
            company,
            previousAttempt: previous?._id,
            mutationId: identity.current.mutationId,
          })
        }}
      >
        <div className={styles.fields}>
          <label className={styles.field}>
            Legal company name
            <input
              name="legalName"
              required
              minLength={2}
              maxLength={200}
              autoComplete="organization"
              defaultValue={values?.legalName}
            />
          </label>
          <label className={styles.field}>
            CAC number
            <input
              name="cacNumber"
              required
              maxLength={40}
              placeholder="For example RC1234567"
              defaultValue={values?.cacNumber}
            />
          </label>
          <label className={styles.field}>
            Industry
            <input name="industry" required maxLength={100} defaultValue={values?.industry} />
          </label>
          <label className={styles.field}>
            Website (optional)
            <input
              name="website"
              type="url"
              maxLength={2048}
              placeholder="https://"
              defaultValue={values?.website}
            />
          </label>
          <label className={`${styles.field} ${styles.full}`}>
            Company location and address
            <textarea
              name="address"
              required
              maxLength={500}
              autoComplete="street-address"
              defaultValue={values?.address}
            />
          </label>
          <label className={`${styles.field} ${styles.full}`}>
            Short company description
            <textarea
              name="description"
              required
              minLength={10}
              maxLength={1500}
              defaultValue={values?.description}
            />
          </label>
          <label className={styles.field}>
            Contact person
            <input
              name="contactName"
              required
              maxLength={161}
              defaultValue={values?.contactName || user.name}
            />
          </label>
          <label className={styles.field}>
            Company contact telephone
            <input
              name="contactPhone"
              type="tel"
              required
              maxLength={30}
              defaultValue={values?.contactPhone || user.telephone}
            />
          </label>
        </div>
        <p className="text-sm text-slate-600">
          Contact email: <strong>{user.email}</strong>. These company contact details do not change
          your candidate profile.
        </p>
        <label className="flex items-start gap-3 text-sm leading-5">
          <input className="mt-1" name="authorizedRepresentative" type="checkbox" required />I
          confirm that I am authorized to represent this company and request access on its behalf.
        </label>
        <p className="text-sm text-slate-600">
          Submitted requests cannot be edited. You can withdraw a pending request and submit a
          corrected version. Approved pilot access has no automatic expiry and can be suspended by
          MCC.
        </p>
        {mutation.isError ? (
          <p role="alert" className={`${styles.notice} ${styles.error}`}>
            {mutation.error.message}
          </p>
        ) : null}
        <div className={styles.actions}>
          <button className={styles.button} type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Submitting request…' : 'Request company access'}
          </button>
          <button
            className={styles.secondary}
            type="button"
            onClick={onCancel}
            disabled={mutation.isPending}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  )
}
