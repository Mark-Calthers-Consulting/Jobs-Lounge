import Link from 'next/link'
import { PiBriefcase, PiChartBar, PiMapPin } from 'react-icons/pi'

import JobFlagBadges from '@/components/JobFlagBadges'
import type { Job } from '@/types/types'
import { hasActiveJobFlag, JOB_FLAG_PRESENTATION } from '@/utils/jobFlags'
import { publicJobLocations, publicJobLocationSummary } from '@/utils/jobPresentation'

export default function PublicVacancyCard({ job }: { job: Job }) {
  const featured = hasActiveJobFlag(job, 'featured')
  const locations = publicJobLocations(job)
  const chipClassName = `inline-flex items-center gap-1.5 px-2 py-1 text-sm ${featured
    ? 'rounded-full bg-blue-100/70 text-[#172d50]'
    : 'rounded bg-[#e3e3e3] text-[#222]'}`

  return (
    <article className={`relative isolate flex min-w-0 flex-col overflow-hidden rounded-xl border p-5 shadow-sm ${featured
      ? JOB_FLAG_PRESENTATION.featured.card
      : 'border-gray-200 bg-white'}`}>
      {featured ? (
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 400 300"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-3/4 w-full"
        >
          <path d="M0 240C130 240 230 110 400 100V300H0Z" fill="#e3efff" />
          <path d="M70 300C200 245 250 145 400 145V300Z" fill="#d6e8ff" />
          <path d="M200 300C280 245 320 190 400 185V300Z" fill="#c9e0fc" fillOpacity="0.6" />
        </svg>
      ) : null}

      <div className="mb-1 flex min-h-10 items-start justify-between gap-2">
        <p className="line-clamp-2 min-w-0 break-words text-sm leading-5 text-gray-600 [overflow-wrap:anywhere]" title={job.company.name}>
          {job.company.name}
        </p>
        <JobFlagBadges job={job} variant="card" />
      </div>
      <h2 className="break-words font-semibold leading-6 [overflow-wrap:anywhere]">{job.title}</h2>
      <p className="my-2 line-clamp-2 break-words text-sm leading-5 text-gray-600 [overflow-wrap:anywhere]">
        {job.description.length > 90 ? `${job.description.slice(0, 90)}…` : job.description}
      </p>
      <div className="mb-3 flex flex-wrap gap-2">
        <p className={chipClassName}>
          {featured ? <PiBriefcase aria-hidden="true" className="size-4 shrink-0" /> : null}
          {job.jobType}
        </p>
        <p className={chipClassName}>
          {featured ? <PiChartBar aria-hidden="true" className="size-4 shrink-0" /> : null}
          {job.level} level
        </p>
      </div>
      <div className={`mt-auto flex items-center justify-between gap-3 border-t pt-3 ${featured ? 'border-blue-200' : 'border-gray-200'}`}>
        <div className="flex min-w-0 flex-1 items-start gap-1.5 text-sm text-gray-600">
          {featured ? <PiMapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[#003B6D]" /> : null}
          <div className="min-w-0">
            <p className="break-words [overflow-wrap:anywhere]">
              {publicJobLocationSummary(job, { compact: true })}
            </p>
            {locations.length > 1 ? (
              <p className="mt-1 text-xs font-semibold text-[#184aa2]">
                {locations.length} locations available
              </p>
            ) : null}
          </div>
        </div>
        <Link
          className="shrink-0 rounded-md bg-[#003B6D] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#092b4b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#184aa2] active:bg-[#001f3a]"
          href={`/vacancies/${job._id}`}
          aria-label={`View ${job.title} at ${job.company.name}`}
        >
          View job
        </Link>
      </div>
    </article>
  )
}
