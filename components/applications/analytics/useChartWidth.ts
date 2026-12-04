'use client'

import { useCallback, useEffect, useState } from 'react'

// Match SVG units to rendered pixels so chart labels do not shrink with cards.
export function useChartWidth() {
  const [element, setElement] = useState<SVGSVGElement | null>(null)
  const ref = useCallback((node: SVGSVGElement | null) => setElement(node), [])
  const [width, setWidth] = useState(600)
  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width)
        setWidth(Math.max(180, Math.round(entry.contentRect.width)))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return { ref, width }
}
