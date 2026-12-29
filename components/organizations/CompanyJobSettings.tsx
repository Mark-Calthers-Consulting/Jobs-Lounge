'use client'
import { useState } from 'react'
import { useOrganizationSettings, useUpdateOrganizationSettings } from '@/hooks/useSettings'
import Modal from '@/components/Modal'
export default function CompanyJobSettings() {
  const settings = useOrganizationSettings()
  const update = useUpdateOrganizationSettings()
  const [field, setField] = useState<'companyJobsEnabled' | 'jobOwnershipEnforced' | null>(null)
  const enabled = field ? settings.data?.[field] === true : false
  return <section className="rounded-xl border border-gray-200 bg-white p-6" aria-labelledby="company-jobs-heading">
    <h2 id="company-jobs-heading" className="text-lg font-semibold">Company job workspaces</h2>
    <p className="mt-2 text-sm text-slate-600">Private draft management only. Enable strict ownership after backing up and migrating every vacancy. Registration is controlled separately.</p>
    <div className="mt-4 flex flex-wrap gap-3">
      {(['jobOwnershipEnforced', 'companyJobsEnabled'] as const).map((key) => <button key={key} type="button" role="switch" aria-checked={settings.data?.[key] === true}
        disabled={settings.isPending || settings.isError || update.isPending || key === 'jobOwnershipEnforced' && settings.data?.companyJobsEnabled}
        onClick={() => { update.reset(); setField(key) }} className="rounded-md border border-[#003b6d] px-3 py-2 text-sm font-semibold text-[#003b6d] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50">
        {key === 'jobOwnershipEnforced' ? `${settings.data?.jobOwnershipEnforced ? 'Disable' : 'Enable'} strict vacancy ownership` : `${settings.data?.companyJobsEnabled ? 'Pause' : 'Enable'} company job workspaces`}
      </button>)}
    </div>
    {settings.isError ? <p role="alert" className="mt-3 text-red-700">Unable to load workspace settings.</p> : null}
    <Modal isOpen={Boolean(field)} onClose={() => setField(null)} title={`${enabled ? 'Disable' : 'Enable'} ${field === 'companyJobsEnabled' ? 'company job workspaces' : 'strict vacancy ownership'}?`}
      actionLabel={update.isPending ? 'Saving…' : 'Confirm change'} disabled={update.isPending} onSubmit={() => {
        if (field && settings.data) update.mutate({ [field]: !enabled, revision: settings.data.revision }, { onSuccess: () => setField(null) })
      }} body={<><p>{enabled ? 'Saved drafts and accounts will not be deleted. Company status views remain available.' : 'Complete backend and worker deployment, index reconciliation, MCC bootstrap and ownership migration first. The server will check ownership readiness before enabling access.'}</p>{update.isError ? <p role="alert" className="mt-3">{update.error.message}</p> : null}</>} />
  </section>
}
