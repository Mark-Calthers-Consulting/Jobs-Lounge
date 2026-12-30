import CompanyRecruitmentOversight from '@/components/organizations/CompanyRecruitmentOversight'
export default async function Page({ params }: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await params
  return <CompanyRecruitmentOversight organizationId={organizationId} />
}
