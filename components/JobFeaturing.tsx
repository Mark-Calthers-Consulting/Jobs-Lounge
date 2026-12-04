'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import type { Job } from '@/types/types'
import { useJobFlagUsage, useUpdateJobFlag } from '@/hooks/useJobFlags'
import { hasActiveJobFlag } from '@/utils/jobFlags'
import { formatDateInTimeZone } from '@/utils/dateTime'
import Modal from './Modal'

export function FeaturedJobUsage() {
    const query = useJobFlagUsage()
    if (query.isLoading) return <span role="status" className="text-sm text-gray-500">Loading featured usage…</span>
    if (query.isError) return <span role="alert" className="text-sm text-red-700">Featured usage unavailable. <button type="button" onClick={() => void query.refetch()} className="underline">Retry</button></span>
    return <span className="text-sm text-gray-600">{query.data?.used} of {query.data?.limit} featured listings</span>
}

export function FeaturingStatus({ job, timeZone }: { job: Job; timeZone: string }) {
    const flag = job.flags?.find((item) => item.type === 'featured')
    if (!flag) return null
    return <span className="text-xs text-gray-500">{hasActiveJobFlag(job, 'featured')
        ? flag.expiresAt ? `Featured until ${formatDateInTimeZone(flag.expiresAt, timeZone)}` : 'Featured until removed'
        : 'Featuring expired'}</span>
}

function FeaturingDialog({ job, onClose }: { job: Job; onClose: () => void }) {
    const usage = useJobFlagUsage()
    const mutation = useUpdateJobFlag()
    const active = hasActiveJobFlag(job, 'featured')
    const existingExpiry = job.flags?.find((flag) => flag.type === 'featured')?.expiresAt
    const dateInZone = (value: string) => {
        const parts = new Intl.DateTimeFormat('en-CA', { timeZone: usage.data?.timeZone || 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value))
        const fields = Object.fromEntries(parts.map(({ type, value: item }) => [type, item]))
        return `${fields.year}-${fields.month}-${fields.day}`
    }
    const [expiry, setExpiry] = useState(existingExpiry ? dateInZone(existingExpiry) : '')
    const [error, setError] = useState('')
    const save = async (enabled: boolean) => {
        setError('')
        try {
            await mutation.mutateAsync({ jobId: job._id, enabled, expiresOn: expiry || null })
            toast.success(enabled ? 'Featuring saved' : 'Featuring removed')
            onClose()
        } catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to save featuring') }
    }
    return <Modal isOpen size="compact" title={active ? 'Manage featuring' : 'Feature job'} onClose={onClose}
        onSubmit={() => void save(true)} actionLabel={mutation.isPending ? 'Saving…' : 'Save featuring'} disabled={mutation.isPending}
        actionDisabled={usage.isLoading || usage.isError}
        body={<div className="space-y-4 text-sm">
            <p className="font-semibold">{job.title} · {job.location}</p>
            <p>{usage.data ? `${usage.data.used} of ${usage.data.limit} featured listings` : 'Loading usage…'}. Grouped locations share one slot.</p>
            <p>Only this location is changed. Featuring gives matching results priority on the vacancies page.</p>
            <label className="block" htmlFor="featuring-expiry">Expiry date (optional)
                <input id="featuring-expiry" type="date" value={expiry} min={dateInZone(new Date().toISOString())} onChange={(event) => setExpiry(event.target.value)} className="mt-2 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400" />
            </label>
            <p className="text-xs text-gray-300">Leave blank until manually removed. Dates expire at the end of the day in {usage.data?.timeZone || 'the organization time zone'}.</p>
            {usage.isError ? <p role="alert">Unable to load usage. <button type="button" onClick={() => void usage.refetch()} className="underline">Retry</button></p> : null}
            {error ? <p role="alert" className="text-red-300">{error}</p> : null}
        </div>}
        footer={active ? <button type="button" disabled={mutation.isPending} onClick={() => void save(false)} className="rounded-md border border-red-300 px-3 py-2 text-sm font-semibold text-red-200 hover:bg-red-950 focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50">Remove featuring</button> : undefined}
    />
}

export function FeatureJobButton({ job }: { job: Job }) {
    const [open, setOpen] = useState(false)
    if (job.status !== 'Open' || job.archivedAt) return null
    return <>
        <button type="button" onClick={() => setOpen(true)} className="rounded-md border border-[#003B6D] px-3 py-2 text-xs font-semibold text-[#003B6D] hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003B6D]">
            {hasActiveJobFlag(job, 'featured') ? 'Manage featuring' : 'Feature job'}
        </button>
        {open ? <FeaturingDialog job={job} onClose={() => setOpen(false)} /> : null}
    </>
}
