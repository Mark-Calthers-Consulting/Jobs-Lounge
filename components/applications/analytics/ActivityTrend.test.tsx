import { act, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import ActivityTrend from './ActivityTrend'

afterEach(() => vi.unstubAllGlobals())
it('keeps chart labels in pixel-sized units when its card narrows', () => {
  let resize: (entries: { contentRect: { width: number } }[]) => void = () => {}
  const disconnect = vi.fn()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: typeof resize) {
        resize = callback
      }
      observe() {}
      disconnect = disconnect
    },
  )
  const view = render(
    <ActivityTrend
      id="test"
      title="Applications"
      daily={[{ date: '2026-12-01', count: 2 }]}
      previousDaily={[{ date: '2026-11-30', count: 1 }]}
      current={2}
      previous={1}
    />,
  )
  act(() => resize([{ contentRect: { width: 280 } }]))
  expect(screen.getByRole('img')).toHaveAttribute('viewBox', '0 0 280 220')
  expect(screen.getByRole('img').querySelector('text')).toHaveAttribute(
    'font-size',
    '12',
  )
  view.unmount()
  expect(disconnect).toHaveBeenCalled()
})
it('starts observing when an empty period is replaced by one with activity', () => {
  const observe = vi.fn()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = observe
      disconnect() {}
    },
  )
  const view = render(
    <ActivityTrend
      id="test"
      title="Applications"
      daily={[{ date: '2026-12-01', count: 0 }]}
      previousDaily={[]}
      current={0}
      previous={0}
    />,
  )
  expect(observe).not.toHaveBeenCalled()
  view.rerender(
    <ActivityTrend
      id="test"
      title="Applications"
      daily={[{ date: '2026-12-01', count: 2 }]}
      previousDaily={[]}
      current={2}
      previous={0}
    />,
  )
  expect(observe).toHaveBeenCalledWith(screen.getByRole('img'))
})
