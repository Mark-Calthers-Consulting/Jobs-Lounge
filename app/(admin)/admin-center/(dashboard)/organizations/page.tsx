import { Suspense } from 'react'
import OrganizationsPage from '@/components/organizations/OrganizationsPage'
export default function Organizations() {
  return (
    <Suspense fallback={<p role="status">Loading organizations…</p>}>
      <OrganizationsPage />
    </Suspense>
  )
}
