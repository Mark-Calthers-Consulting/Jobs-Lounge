import CompanyRecruitmentOversight from '@/components/organizations/CompanyRecruitmentOversight'
export default async function Page({ params }: { params: Promise<{ organizationId: string; applicationId: string }> }) {
  const { organizationId, applicationId } = await params
  return <CompanyRecruitmentOversight organizationId={organizationId} applicationId={applicationId} />
}
