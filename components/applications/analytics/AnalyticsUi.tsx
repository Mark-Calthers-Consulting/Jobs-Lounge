'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { IconType } from 'react-icons'
import { PiArrowDown, PiArrowUp, PiInfo } from 'react-icons/pi'
import type { AnalyticsComparison } from '@/types/types'
import { count, rate } from './reporting'

export const control =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2] disabled:cursor-not-allowed disabled:opacity-50'
export const action = `${control} font-semibold hover:bg-slate-50 active:translate-y-px`
export const link =
  'text-sm font-semibold text-[#184aa2] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]'
export const panel = 'min-w-0 rounded-xl border border-slate-200 bg-white p-4'
export const pct = (value: number, total: number) =>
  total ? Math.round((value / total) * 1000) / 10 : 0

const tooltipPosition = (rect: DOMRect) => ({
  left: Math.max(16, Math.min(rect.left - 100, window.innerWidth - 240)),
  top: Math.min(rect.bottom + 6, Math.max(16, window.innerHeight - 320)),
})

export function InfoTip({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ left: 16, top: 16 })
  const button = useRef<HTMLButtonElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const show = () => {
    if (timer.current) clearTimeout(timer.current)
    const rect = button.current?.getBoundingClientRect()
    if (rect) setPosition(tooltipPosition(rect))
    setOpen(true)
  }
  const hide = () => {
    timer.current = setTimeout(() => setOpen(false), 150)
  }
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  useEffect(() => {
    if (!open) return
    const close = () => {
      if (document.activeElement === button.current) {
        const rect = button.current?.getBoundingClientRect()
        if (rect) setPosition(tooltipPosition(rect))
      } else setOpen(false)
    }
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [open])
  return (
    <span
      className="relative inline-flex shrink-0 align-middle"
      onPointerEnter={show}
      onPointerLeave={hide}
    >
      <button
        type="button"
        aria-label={`About ${label}`}
        aria-describedby={open ? id : undefined}
        ref={button}
        onFocus={show}
        onBlur={() => setOpen(false)}
        onClick={show}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            setOpen(false)
          }
        }}
        className="inline-flex size-6 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-[#003B6D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#184aa2]"
      >
        <PiInfo aria-hidden="true" className="size-4" />
      </button>
      {open
        ? createPortal(
            <span
              id={id}
              role="tooltip"
              onPointerEnter={show}
              onPointerLeave={hide}
              style={position}
              className="fixed z-50 max-h-80 w-56 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-lg bg-slate-950 p-3 text-left text-xs font-normal leading-5 text-white shadow-lg"
            >
              {children}
            </span>,
            document.body,
          )
        : null}
    </span>
  )
}

export function SectionHeading({
  id,
  title,
  icon: Icon,
  info,
  children,
}: {
  id: string
  title: string
  icon: IconType
  info?: string
  children?: ReactNode
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <Icon aria-hidden="true" className="size-6 shrink-0 text-[#003B6D]" />
        <h2
          id={id}
          className="text-xl font-semibold text-balance text-slate-950"
        >
          {title}
        </h2>
        {info ? <InfoTip label={title}>{info}</InfoTip> : null}
      </div>
      {children}
    </div>
  )
}

export function Change({ value }: { value: AnalyticsComparison }) {
  if (value.previous === 0)
    return (
      <span className="text-xs font-medium text-slate-500">
        No comparison activity
      </span>
    )
  if (!value.change)
    return (
      <span className="text-xs font-semibold text-slate-500">
        No change · 0%
      </span>
    )
  const Icon = value.change > 0 ? PiArrowUp : PiArrowDown
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold ${value.change > 0 ? 'text-emerald-700' : 'text-red-700'}`}
    >
      <Icon aria-hidden="true" />
      <span className="sr-only">{value.change > 0 ? 'Up' : 'Down'} </span>
      {Math.abs(value.percentageChange || 0)}%
      <span className="sr-only">
        {' '}
        · absolute change {value.change > 0 ? '+' : '−'}
        {count(Math.abs(value.change))}
      </span>
    </span>
  )
}

export function Metric({
  label,
  value,
  icon: Icon,
  info,
  dailyAverage,
}: {
  label: string
  value: AnalyticsComparison
  icon: IconType
  info: string
  dailyAverage?: AnalyticsComparison
}) {
  return (
    <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
      <dt className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Icon aria-hidden="true" className="size-6 shrink-0 text-[#003B6D]" />
        {label}
        <InfoTip label={label}>{info}</InfoTip>
      </dt>
      <dd className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-3xl font-semibold tabular-nums text-slate-950">
          {count(value.current)}
        </span>
        <Change value={value} />
      </dd>
      <p className="mt-1 text-xs text-slate-600">
        {count(value.previous)} in comparison period
      </p>
      {dailyAverage ? (
        <p className="mt-2 text-xs text-slate-600">
          Per day: <strong>{rate(dailyAverage.current)}</strong> selected ·{' '}
          <strong>{rate(dailyAverage.previous)}</strong> comparison
          <br />
          <span>
            {rate(Math.abs(dailyAverage.change))}{' '}
            {dailyAverage.change < 0 ? 'fewer' : 'more'} per day ·{' '}
            {dailyAverage.previous === 0
              ? 'No comparison activity'
              : `${dailyAverage.percentageChange! > 0 ? '+' : ''}${dailyAverage.percentageChange}%`}
          </span>
        </p>
      ) : null}
    </div>
  )
}
