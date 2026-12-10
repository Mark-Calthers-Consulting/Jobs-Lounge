import type { Metadata } from 'next'

import CareerInsightsListing from '@/components/CareerInsightsListing'

const origin = (process.env.NEXT_PUBLIC_ORIGIN || 'https://jobslounge.markcalthers.com').replace(/\/+$/, '')
const description = 'Practical career advice on CVs, applications, interviews and working life. Read the latest career insights from Jobs Lounge.'

export const metadata: Metadata = {
  title: 'Career insights | Jobs Lounge',
  description,
  alternates: { canonical: `${origin}/blog` },
  openGraph: {
    type: 'website',
    url: `${origin}/blog`,
    siteName: 'Jobs Lounge',
    title: 'Career insights | Jobs Lounge',
    description,
    images: [{ url: `${origin}/career-insights-hero.webp`, width: 2172, height: 724, alt: 'A professional planning her next career steps' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Career insights | Jobs Lounge',
    description,
    images: [`${origin}/career-insights-hero.webp`],
  },
}

export default function CareerInsightsPage() {
  return <CareerInsightsListing />
}
