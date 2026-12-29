import CompanyWorkspace from '@/components/company/CompanyWorkspace'
export default async function Page({ params }: { params: Promise<{ organizationId: string; jobId: string }> }) {
  const { organizationId, jobId } = await params
  return <CompanyWorkspace organizationId={organizationId} jobId={jobId} mode="edit" />
}
