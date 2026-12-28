import type { Metadata } from 'next'
import CompanyShell from '@/components/company/CompanyShell'
export const metadata: Metadata = {
  title: 'Company access | Jobs Lounge',
  robots: { index: false, follow: false },
}
export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return <CompanyShell>{children}</CompanyShell>
}
