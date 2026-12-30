'use client'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { organizationDetail } from '@/api/organizations'
import { useUser } from '@/hooks/useUsers'
import CompanyApplications from '@/components/company/CompanyApplications'
import CompanyApplicationReview from '@/components/company/CompanyApplicationReview'
import { companyReviewRetry } from '@/hooks/useCompanyApplications'

export default function CompanyRecruitmentOversight({ organizationId, applicationId }: { organizationId: string; applicationId?: string }) {
  const user = useUser().data
  const company = useQuery({ queryKey: ['organization-oversight', user?._id, organizationId],
    queryFn: () => organizationDetail('companies', organizationId), enabled: Boolean(user),
    retry: companyReviewRetry, refetchInterval: 30000 })
  const base = `/admin-center/organizations/${organizationId}`
  if (company.isPending) return <div role="status" className="h-32 animate-pulse rounded-xl bg-slate-100"><span className="sr-only">Loading company</span></div>
  if (company.isError || !company.data || !('kind' in company.data) || company.data.kind !== 'external') return <p role="alert">Company recruitment is unavailable. <button type="button" className="underline" onClick={() => void company.refetch()}>Try again</button></p>
  return <div>
    <Link className="mb-4 inline-block font-semibold text-[#003b6d] underline" href="/admin-center/organizations">Back to Organizations</Link>
    <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
      <h2 className="text-lg font-semibold">{company.data.details.legalName}</h2>
      <p className="mt-2 text-sm text-slate-600">Read only · {company.data.status === 'suspended' ? 'Suspended company' : 'Active company'}. You can inspect applications and submitted documents, but cannot change recruitment decisions or notes.</p>
      <nav aria-label="Company oversight" className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-[#003b6d]">
        <Link className="underline" href={`${base}/jobs`}>Vacancies</Link>
        <Link className="underline" href={`${base}/applications`} aria-current={!applicationId ? 'page' : undefined}>Applicants</Link>
      </nav>
    </div>
    {applicationId ? <CompanyApplicationReview key={`${user?._id}:${organizationId}:${applicationId}`} organizationId={organizationId} applicationId={applicationId} oversight />
      : <CompanyApplications key={`${user?._id}:${organizationId}`} organizationId={organizationId} oversight />}
  </div>
}
