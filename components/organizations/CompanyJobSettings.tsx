'use client'
import { useState } from 'react'
import { useOrganizationSettings, useUpdateOrganizationSettings } from '@/hooks/useSettings'
import Modal from '@/components/Modal'
export default function CompanyJobSettings() {
  const settings = useOrganizationSettings()
  const update = useUpdateOrganizationSettings()
  const [confirm, setConfirm] = useState<'companyJobsEnabled' | 'publicCompanyRecruitmentEnabled' | null>(null)
  const enabled = settings.data?.companyJobsEnabled === true
  const publicEnabled = settings.data?.publicCompanyRecruitmentEnabled === true
  const current = confirm === 'companyJobsEnabled' ? enabled : publicEnabled
  return <section className="rounded-xl border border-gray-200 bg-white p-6" aria-labelledby="company-jobs-heading">
    <h2 id="company-jobs-heading" className="text-lg font-semibold">Company job workspaces</h2>
    <p className="mt-2 text-sm leading-6 text-slate-600">{enabled ? 'Approved companies can manage vacancies and review applications.' : 'Company recruitment workspaces are paused.'} Pausing workspaces also hides company vacancies and stops new applications. Company status views remain available.</p>
    <button type="button" role="switch" aria-checked={enabled}
      disabled={settings.isPending || settings.isError || update.isPending || !settings.data}
      onClick={() => { update.reset(); setConfirm('companyJobsEnabled') }} className="mt-4 rounded-md border border-[#003b6d] px-3 py-2 text-sm font-semibold text-[#003b6d] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50">
      {enabled ? 'Pause company job workspaces' : 'Enable company job workspaces'}
    </button>
    <h3 className="mt-6 text-lg font-semibold">Public company recruitment</h3>
    <p className="mt-2 text-sm leading-6 text-slate-600">{enabled && publicEnabled ? 'Live for active companies.' : publicEnabled ? 'Enabled, but company workspaces are paused. Open vacancies resume when workspaces return.' : 'Public company recruitment is paused.'} Controls publishing, public visibility and new applications. Pausing this alone leaves draft management and applicant review available. MCC vacancies are unaffected.</p>
    <button type="button" role="switch" aria-checked={publicEnabled} aria-label="Public company recruitment"
      disabled={settings.isPending || settings.isError || update.isPending || !settings.data || !enabled && !publicEnabled}
      onClick={() => { update.reset(); setConfirm('publicCompanyRecruitmentEnabled') }}
      className="mt-4 rounded-md border border-[#003b6d] px-3 py-2 text-sm font-semibold text-[#003b6d] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50">
      {publicEnabled ? 'Pause public recruitment' : 'Enable public recruitment'}
    </button>
    <p className="mt-4 text-sm text-slate-600">Vacancy ownership is always enforced and cannot be disabled. Company registration is controlled separately.</p>
    {settings.isError ? <p role="alert" className="mt-3 text-red-700">Unable to load workspace settings.</p> : null}
    <Modal isOpen={Boolean(confirm)} onClose={() => setConfirm(null)} title={`${current ? 'Pause' : 'Enable'} ${confirm === 'companyJobsEnabled' ? 'company job workspaces' : 'public company recruitment'}?`}
      actionLabel={update.isPending ? 'Saving…' : 'Confirm change'} disabled={update.isPending} onSubmit={() => {
        if (settings.data && confirm) update.mutate({ [confirm]: !current, revision: settings.data.revision }, { onSuccess: () => setConfirm(null) })
      }} body={<><p>{confirm === 'companyJobsEnabled' ? current ? 'Owners lose workspace and applicant access. Company vacancies become hidden and stop accepting applications. Accounts, jobs and review history are retained.' : 'Active owners regain workspace access. If public recruitment is enabled, their existing Open vacancies resume automatically.' : current ? 'Company vacancies become hidden and stop accepting applications. Owners can still manage drafts and review existing applicants.' : 'Approved, active companies can publish directly. Existing Open vacancies resume automatically; drafts, closed and archived vacancies stay private.'} No job statuses are rewritten. MCC oversight and company status views remain available.</p>{update.isError ? <p role="alert" className="mt-3">{update.error.message}</p> : null}</>} />
  </section>
}
