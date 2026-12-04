import { apiPath } from './base'
import { csrfFetch } from './csrf'
import { readApiResponse } from './errors'
import type { ApiSuccess, Job, JobFlagType, JobFlagUsage } from '@/types/types'

export const fetchJobFlagUsage = async (): Promise<JobFlagUsage> => {
    const response = await fetch(apiPath('/jobs/flags/usage'), { credentials: 'include', cache: 'no-store' })
    return (await readApiResponse<ApiSuccess<JobFlagUsage>>(response, 'Unable to load featured usage')).data
}

export const updateJobFlag = async ({ jobId, type = 'featured', enabled, expiresOn }: {
    jobId: string; type?: JobFlagType; enabled: boolean; expiresOn?: string | null
}) => {
    const response = await csrfFetch(apiPath(`/jobs/${encodeURIComponent(jobId)}/flags/${type}`), {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, expiresOn: expiresOn || null }),
    })
    return (await readApiResponse<ApiSuccess<{ job: Job; usage: JobFlagUsage }>>(response, 'Unable to update featuring')).data
}
