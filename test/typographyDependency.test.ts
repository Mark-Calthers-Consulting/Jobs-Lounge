// @vitest-environment node
import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const projectRequire = createRequire(import.meta.url)
const { commonTrailingPseudos } = projectRequire('@tailwindcss/typography/src/utils') as {
  commonTrailingPseudos: (selector: string) => [string | null, string]
}

describe('patched typography selector parser', () => {
  it('preserves the shared list-marker pseudo element', () => {
    expect(commonTrailingPseudos('ol > li::before, ul > li::before'))
      .toEqual(['::before', 'ol > li, ul > li'])
  })

  it('does not combine different pseudo elements', () => {
    const selector = 'p::before, p::after'
    expect(commonTrailingPseudos(selector)).toEqual([null, selector])
  })

  it('keeps nested selectors and not-prose exclusions unchanged', () => {
    const selector = ':where(a):not(:where([class~="not-prose"], [class~="not-prose"] *))'
    expect(commonTrailingPseudos(selector)).toEqual([null, selector])
  })
})
