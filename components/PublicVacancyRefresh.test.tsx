import { act, render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import PublicVacancyRefresh from './PublicVacancyRefresh'
const refresh = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
afterEach(() => { vi.useRealTimers(); vi.clearAllMocks() })
it('refreshes visible details every minute and on focus, cleaning up after unmount', () => {
  vi.useFakeTimers()
  const mounted = render(<PublicVacancyRefresh />)
  act(() => { vi.advanceTimersByTime(60000) })
  expect(refresh).toHaveBeenCalledTimes(1)
  act(() => window.dispatchEvent(new Event('focus')))
  expect(refresh).toHaveBeenCalledTimes(2)
  mounted.unmount()
  act(() => { vi.advanceTimersByTime(60000); window.dispatchEvent(new Event('focus')) })
  expect(refresh).toHaveBeenCalledTimes(2)
})
