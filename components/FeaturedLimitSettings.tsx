'use client'

import { useState } from 'react'
import { useOrganizationSettings, useUpdateOrganizationSettings } from '@/hooks/useSettings'
import { useJobFlagUsage } from '@/hooks/useJobFlags'

export default function FeaturedLimitSettings() {
    const settings = useOrganizationSettings()
    const usage = useJobFlagUsage()
    const mutation = useUpdateOrganizationSettings()
    const [value, setValue] = useState<string | null>(null)
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')
    const save = async (event: React.FormEvent) => {
        event.preventDefault()
        if (!settings.data) return
        setError(''); setMessage('')
        const limit = Number(value ?? settings.data.jobFlagLimits?.featured ?? 3)
        if (!Number.isSafeInteger(limit) || limit < 1) { setError('Enter a positive whole number.'); return }
        try {
            await mutation.mutateAsync({ revision: settings.data.revision, jobFlagLimits: { featured: limit } })
            setValue(null); setMessage('Featured limit saved.')
        } catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to save the featured limit.') }
    }
    return <section className="rounded-xl border border-gray-200 bg-white p-6" aria-labelledby="featured-limit-heading">
        <h2 id="featured-limit-heading" className="text-lg font-semibold text-gray-950">Featured jobs</h2>
        <p className="mt-2 text-sm text-gray-600">Set the global maximum. Grouped locations share one slot. Remove featuring before reducing the limit below current usage.</p>
        {usage.data ? <p className="mt-2 text-sm">{usage.data.used} of {usage.data.limit} featured listings</p> : null}
        {usage.isError ? <p role="alert" className="mt-2 text-sm text-red-700">Usage unavailable. <button onClick={() => void usage.refetch()} className="underline">Retry</button></p> : null}
        <form onSubmit={(event) => void save(event)} className="mt-4 flex flex-wrap items-end gap-4">
            <label className="text-sm font-medium" htmlFor="featured-limit">Maximum featured listings
                <input id="featured-limit" type="number" min="1" step="1" required value={value ?? settings.data?.jobFlagLimits?.featured ?? 3} onChange={(event) => { setValue(event.target.value); setMessage('') }} className="mt-2 block w-40 rounded-md border border-gray-300 px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003B6D]" />
            </label>
            <button disabled={mutation.isPending || !settings.data || usage.isLoading || usage.isError} className="rounded-md bg-[#003B6D] px-3 py-2 text-sm font-semibold text-white hover:bg-[#184aa2] focus-visible:ring-2 focus-visible:ring-[#003B6D] disabled:opacity-50">{mutation.isPending ? 'Saving…' : 'Save limit'}</button>
        </form>
        {error ? <p role="alert" className="mt-2 text-sm text-red-700">{error}</p> : null}
        {message ? <p role="status" className="mt-2 text-sm text-emerald-700">{message}</p> : null}
    </section>
}
