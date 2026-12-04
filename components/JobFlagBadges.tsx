import type { Job } from '@/types/types'
import { hasActiveJobFlag, JOB_FLAG_PRESENTATION } from '@/utils/jobFlags'

export default function JobFlagBadges({ job }: { job: Job }) {
    return Object.entries(JOB_FLAG_PRESENTATION).map(([type, presentation]) => (
        hasActiveJobFlag(job, type as keyof typeof JOB_FLAG_PRESENTATION)
            ? <span key={type} className={`inline-flex shrink-0 items-center rounded px-2 py-1 text-xs font-semibold ${presentation.badge}`}>{presentation.label}</span>
            : null
    ))
}
