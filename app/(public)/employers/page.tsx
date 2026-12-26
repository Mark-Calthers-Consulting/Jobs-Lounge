import type { Metadata } from 'next'

import EmployerLandingPage from '@/components/employers/EmployerLandingPage'

const origin = (process.env.NEXT_PUBLIC_ORIGIN || 'https://jobslounge.markcalthers.com').replace(/\/+$/, '')
const title = 'For employers | Jobs Lounge'
const description = 'Great hires. Stronger teams. Explore the Jobs Lounge hiring experience and talk to Mark Calthers Consulting about your next vacancy.'

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${origin}/employers` },
  openGraph: {
    type: 'website',
    url: `${origin}/employers`,
    siteName: 'Jobs Lounge',
    title,
    description,
    images: [{ url: `${origin}/employers/hero-team.webp`, width: 1536, height: 1024, alt: 'Three Nigerian professionals' }],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [`${origin}/employers/hero-team.webp`],
  },
}

export default function EmployersPage() {
  return <EmployerLandingPage />
}
