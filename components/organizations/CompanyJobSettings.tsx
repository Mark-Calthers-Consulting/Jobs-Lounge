'use client'
import { useState } from 'react'
import { useOrganizationSettings, useUpdateOrganizationSettings } from '@/hooks/useSettings'
import Modal from '@/components/Modal'
export default function CompanyJobSettings() {
  const settings = useOrganizationSettings()
  const update = useUpdateOrganizationSettings()
  const [confirm, setConfirm] = useState(false)
  const enabled = settings.data?.companyJobsEnabled === true
  return <section className="rounded-xl border border-gray-200 bg-white p-6" aria-labelledby="company-jobs-heading">
    <h2 id="company-jobs-heading" className="text-lg font-semibold">Company job workspaces</h2>
    <p className="mt-2 text-sm leading-6 text-slate-600">{enabled ? 'Approved companies can access their private recruitment workspace.' : 'Company recruitment workspaces are paused.'} Owners can prepare private drafts and review recorded applications. Public publishing and new company applications are not available yet.</p>
    <button type="button" role="switch" aria-checked={enabled}
      disabled={settings.isPending || settings.isError || update.isPending || !settings.data}
      onClick={() => { update.reset(); setConfirm(true) }} className="mt-4 rounded-md border border-[#003b6d] px-3 py-2 text-sm font-semibold text-[#003b6d] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50">
      {enabled ? 'Pause company job workspaces' : 'Enable company job workspaces'}
    </button>
    <p className="mt-4 text-sm text-slate-600">Vacancy ownership is always enforced and cannot be disabled. Company registration is controlled separately.</p>
    {settings.isError ? <p role="alert" className="mt-3 text-red-700">Unable to load workspace settings.</p> : null}
    <Modal isOpen={confirm} onClose={() => setConfirm(false)} title={`${enabled ? 'Pause' : 'Enable'} company job workspaces?`}
      actionLabel={update.isPending ? 'Saving…' : 'Confirm change'} disabled={update.isPending} onSubmit={() => {
        if (settings.data) update.mutate({ companyJobsEnabled: !enabled, revision: settings.data.revision }, { onSuccess: () => setConfirm(false) })
      }} body={<><p>{enabled ? 'Owners will lose workspace and applicant access, but saved drafts, applications and accounts will not be deleted. Company sign in and status views remain available.' : 'Approved, active companies will gain private draft workspaces and access to their recorded applications. Public publishing and new company applications remain unavailable. The server will verify vacancy ownership before enabling access.'}</p>{update.isError ? <p role="alert" className="mt-3">{update.error.message}</p> : null}</>} />
  </section>
}
