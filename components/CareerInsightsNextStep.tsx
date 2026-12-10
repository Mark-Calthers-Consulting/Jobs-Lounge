'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { PiArrowRight } from 'react-icons/pi'

import styles from './CareerInsightsListing.module.css'

const lines = ['A little guidance.', 'A more confident next step.']

export default function CareerInsightsNextStep() {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const words = heading.current?.querySelectorAll<HTMLElement>('[data-word]')
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return
        target.setAttribute('data-revealed', 'true')
        observer.unobserve(target)
      })
    }, { threshold: 1, rootMargin: '0px 0px -24px 0px' })
    words?.forEach((word, index) => {
      word.dataset.revealed = 'false'
      word.style.transitionDelay = `${index * 90}ms`
      observer.observe(word)
    })
    return () => observer.disconnect()
  }, [])

  return (
    <aside aria-labelledby="career-next-step-heading" className="border-t border-[#dce6f1] bg-[#f0f5fb]">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12 lg:px-8">
        <div>
          <h2 ref={heading} id="career-next-step-heading" className={`${styles.nextStepHeading} max-w-[42.5rem] text-balance text-4xl font-semibold text-[#101A35]`}>
            {lines.map((line) => (
              <span key={line} className="block">
                {line.split(' ').map((word, index) => (
                  <span key={`${word}-${index}`} data-word="">{word}{' '}</span>
                ))}
              </span>
            ))}
          </h2>
          <p className="mt-4 max-w-xl text-pretty text-base text-slate-600">
            Put what you&apos;ve learned into practice. Find a role that fits your skills and ambitions.
          </p>
        </div>
        <Link href="/vacancies" className={`${styles.action} inline-flex min-h-10 w-fit items-center justify-center gap-3 rounded-lg bg-[#d82b3a] px-3 py-2 text-base font-semibold text-white hover:bg-[#b91f30] focus-visible:outline-[#101A35]`}>
          Browse vacancies <PiArrowRight aria-hidden="true" className="text-lg" />
        </Link>
      </div>
    </aside>
  )
}
