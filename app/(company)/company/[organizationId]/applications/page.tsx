import CompanyWorkspace from '@/components/company/CompanyWorkspace'
export default async function Page({ params }: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await params
  return <CompanyWorkspace organizationId={organizationId} mode="applications" />
}
