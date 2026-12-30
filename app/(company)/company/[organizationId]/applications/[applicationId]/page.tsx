import CompanyWorkspace from '@/components/company/CompanyWorkspace'
export default async function Page({ params }: { params: Promise<{ organizationId: string; applicationId: string }> }) {
  const { organizationId, applicationId } = await params
  return <CompanyWorkspace organizationId={organizationId} applicationId={applicationId} mode="review" />
}
