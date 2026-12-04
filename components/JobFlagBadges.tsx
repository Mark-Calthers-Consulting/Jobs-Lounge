import type { Job } from '@/types/types'
import { hasActiveJobFlag, JOB_FLAG_PRESENTATION } from '@/utils/jobFlags'
import { PiStarFill } from 'react-icons/pi'

export default function JobFlagBadges({ job, variant = 'default' }: { job: Job; variant?: 'default' | 'card' }) {
    return Object.entries(JOB_FLAG_PRESENTATION).map(([type, presentation]) => (
        hasActiveJobFlag(job, type as keyof typeof JOB_FLAG_PRESENTATION)
            ? <span key={type} className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-semibold ${variant === 'card' ? presentation.cardBadge ?? presentation.badge : presentation.badge}`}>
                {variant === 'card' && type === 'featured' ? <PiStarFill aria-hidden="true" className="size-3" /> : null}
                {presentation.label}
            </span>
            : null
    ))
}
