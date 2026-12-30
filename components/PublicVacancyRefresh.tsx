'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

// Refresh server-rendered vacancy details too, not just React Query listings.
export default function PublicVacancyRefresh() {
  const router = useRouter()
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') router.refresh() }
    const interval = window.setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(interval); window.removeEventListener('focus', refresh) }
  }, [router])
  return null
}
