'use client'
import { useState } from 'react'
import { useOrganizationSettings, useUpdateOrganizationSettings } from '@/hooks/useSettings'
import Modal from '@/components/Modal'
export default function CompanyRegistrationSettings() {
  const settings = useOrganizationSettings()
  const update = useUpdateOrganizationSettings()
  const [confirm, setConfirm] = useState(false)
  const enabled = settings.data?.companyRegistrationEnabled === true
  return (
    <section
      className="rounded-xl border border-gray-200 bg-white p-6"
      aria-labelledby="company-registration-heading"
    >
      <h2 id="company-registration-heading" className="text-lg font-semibold">
        Company pilot registration
      </h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {enabled
          ? 'New employer accounts and company access requests are open.'
          : 'New employer accounts and company access requests are paused.'}{' '}
        Sign-in, status views and MCC reviews remain available. Approved pilot access is free and
        has no automatic expiry.
      </p>
      <button
        role="switch"
        aria-checked={enabled}
        disabled={settings.isPending || settings.isError || update.isPending}
        type="button"
        className="mt-4 rounded-md border border-[#003b6d] px-3 py-2 text-sm font-semibold text-[#003b6d] focus-visible:outline-2 focus-visible:outline-offset-4"
        onClick={() => {
          update.reset()
          setConfirm(true)
        }}
      >
        {enabled ? 'Pause company requests' : 'Enable company requests'}
      </button>
      {update.isError ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {update.error.message}
        </p>
      ) : null}
      <Modal
        isOpen={confirm}
        size="compact"
        title={enabled ? 'Pause company registration?' : 'Enable free pilot registration?'}
        actionLabel={update.isPending ? 'Saving…' : enabled ? 'Pause requests' : 'Enable requests'}
        disabled={update.isPending}
        onClose={() => setConfirm(false)}
        onSubmit={() => {
          if (settings.data)
            update.mutate(
              { companyRegistrationEnabled: !enabled, revision: settings.data.revision },
              { onSuccess: () => setConfirm(false) },
            )
        }}
        body={
          <div>
            <p>
              {enabled
                ? 'New accounts, requests and revised submissions will stop. Existing companies and pending reviews are unaffected.'
                : 'Enable this only after backend and worker deployment, index reconciliation, MCC bootstrap and smoke testing. Each company will still require MCC approval.'}
            </p>
            {update.isError ? (
              <p role="alert" className="mt-3">
                {update.error.message}
              </p>
            ) : null}
          </div>
        }
      />
    </section>
  )
}
