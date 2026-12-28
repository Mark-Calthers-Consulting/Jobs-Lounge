'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { PiArrowUpRightBold } from 'react-icons/pi'

import styles from './Employers.module.css'

const links = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '/employers', label: 'For employers', current: true },
  { href: '#employer-access', label: 'Pricing' },
  { href: '#recruitment-services', label: 'Recruitment services' },
]

export default function EmployerNavigation() {
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      menuButton.current?.focus()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [open])

  return (
    <header className={styles.header}>
      <div className={styles.navigation}>
        <Link href="/" aria-label="Jobs Lounge home" className={styles.logo}>
          <Image src="/logo.svg" width={88} height={60} alt="" loading="eager" />
        </Link>

        <nav aria-label="Employer navigation" className={styles.desktopNavigation}>
          {links.map(({ href, label, current }) => (
            <Link key={href} href={href} aria-current={current ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>

        <div className={styles.headerActions}>
          <Link href="/company/login" className={styles.login}>Company sign in</Link>
          <Link href="/company/register" className={`${styles.button} ${styles.headerCta}`}>
            Request company access <span className={styles.buttonIcon}><PiArrowUpRightBold aria-hidden="true" /></span>
          </Link>
        </div>

        <button
          ref={menuButton}
          type="button"
          className={styles.menuButton}
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? 'Close employer navigation' : 'Open employer navigation'}
          aria-expanded={open}
          aria-controls="employer-mobile-navigation"
        >
          <span aria-hidden="true" className={`${styles.menuLines} ${open ? styles.menuLinesOpen : ''}`}>
            <span /><span />
          </span>
        </button>
      </div>

      <nav
        id="employer-mobile-navigation"
        aria-label="Employer mobile navigation"
        className={styles.mobileNavigation}
        hidden={!open}
      >
        {links.map(({ href, label, current }) => (
          <Link key={href} href={href} aria-current={current ? 'page' : undefined} onClick={() => setOpen(false)}>
            {label}
          </Link>
        ))}
        <Link href="/company/register" onClick={() => setOpen(false)}>Request company access</Link>
        <Link href="/company/login" onClick={() => setOpen(false)}>Company sign in</Link>
        <Link href="/admin-center/login" onClick={() => setOpen(false)}>MCC team log in</Link>
        <Link href="/vacancies" onClick={() => setOpen(false)}>Looking for a job? Browse vacancies</Link>
      </nav>
    </header>
  )
}
