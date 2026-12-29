import Link from 'next/link'
import CompanyJobDirectory from '@/components/company/CompanyJobDirectory'
export default async function Page({ params }: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await params
  return <>
    <Link className="mb-4 inline-block font-semibold text-[#003b6d] underline" href="/admin-center/organizations">Back to Organizations</Link>
    <h1 className="mb-6 text-2xl font-bold">Company vacancies</h1>
    <CompanyJobDirectory organizationId={organizationId} oversight />
  </>
}
