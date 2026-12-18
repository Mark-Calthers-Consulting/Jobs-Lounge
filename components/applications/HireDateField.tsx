'use client'

import { useId } from 'react'
import { usePlatformSettings } from '@/components/PlatformSettingsProvider'

export const hireDateToday = (timeZone: string) => {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date()).filter(({ type }) => type !== 'literal').map(({ type, value }) => [type, value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

export const displayHireDate = (date: string) => new Intl.DateTimeFormat('en-NG', {
  year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
}).format(new Date(`${date}T12:00:00Z`))

export default function HireDateField({ value, onChange, bulk = false }: {
  value: string; onChange: (value: string) => void; bulk?: boolean
}) {
  const { timeZone } = usePlatformSettings()
  const id = useId()
  return <div className="space-y-3">
    <label htmlFor={id} className="block text-sm font-semibold">
      Actual hire date
      <input id={id} type="date" required max={hireDateToday(timeZone)} value={value}
        onChange={(event) => onChange(event.target.value)} aria-describedby={`${id}-help`}
        className="mt-2 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400" />
    </label>
    <p id={`${id}-help`} className="text-sm text-pretty">Use the day the candidate was hired, not the day you are recording it. Dates use {timeZone}. Candidates are not notified.</p>
    {bulk ? <p className="text-sm text-pretty">This date applies to newly hired applications only. Applications already marked Hired keep their existing date.</p> : null}
  </div>
}
