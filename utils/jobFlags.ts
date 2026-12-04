import type { Job, JobFlagType } from '@/types/types'

export const JOB_FLAG_PRESENTATION: Record<JobFlagType, { label: string; badge: string; card: string }> = {
    featured: {
        label: 'Featured', badge: 'bg-[#003B6D] text-white', card: 'border-[#003B6D] bg-blue-50',
    },
}

export const hasActiveJobFlag = (job: Job, type: JobFlagType) => {
    if (job.status !== 'Open' || job.archivedAt) return false
    // Private staff responses include source dates; public responses contain only computed keys.
    if (job.flags) return job.flags.some((flag) => flag.type === type && (!flag.expiresAt || new Date(flag.expiresAt).getTime() > Date.now()))
    return job.activeFlags?.includes(type) ?? false
}
