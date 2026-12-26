'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { PiArrowUpRightBold } from 'react-icons/pi'

import styles from './Employers.module.css'

const lines = ['Less admin.', 'More time for the right people.']

export default function EmployerClosingStatement() {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!('IntersectionObserver' in window) || !window.matchMedia
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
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
    <section aria-labelledby="employer-next-step" className={styles.closing}>
      <p className={styles.eyebrow}>Your next chapter starts with a great hire</p>
      <h2 ref={heading} id="employer-next-step" className={styles.closingHeading}>
        {lines.map((line) => (
          <span className={styles.statementLine} key={line}>
            {line.split(' ').map((word, index) => <span key={`${word}-${index}`} data-word="">{word}{' '}</span>)}
          </span>
        ))}
      </h2>
      <p>Tell us who you&apos;re looking for. Let&apos;s take the next step together.</p>
      <Link href="/contact" className={styles.button}>
        Post your first job <span className={styles.buttonIcon}><PiArrowUpRightBold aria-hidden="true" /></span>
      </Link>
    </section>
  )
}
