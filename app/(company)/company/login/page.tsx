import CompanyAuthForm from '@/components/company/CompanyAuthForm'
export default async function CompanyLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  return <CompanyAuthForm nextPath={(await searchParams).next} />
}
