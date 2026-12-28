'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useUser } from '@/hooks/useUsers'
import { useLogout } from '@/hooks/useAuth'
import { usePathname, useRouter } from 'next/navigation'
import styles from './Company.module.css'

export default function CompanyShell({ children }: { children: React.ReactNode }) {
  const { data: user } = useUser()
  const logout = useLogout()
  const router = useRouter()
  const pathname = usePathname()
  return (
    <div className={styles.shell}>
      <header className={styles.navigation}>
        <Link href="/employers" aria-label="Jobs Lounge for employers">
          <Image src="/logo.svg" width={80} height={56} alt="" />
        </Link>
        <nav aria-label="Company navigation" className={styles.links}>
          <Link href="/employers">For employers</Link>
          {user?.role === 'user' ? <Link href="/dashboard">Candidate dashboard</Link> : null}
          {user && ['user', 'employer'].includes(user.role) ? (
            <Link href="/company" aria-current={pathname === '/company' ? 'page' : undefined}>
              My companies
            </Link>
          ) : null}
          <Link href="/admin-center/login">MCC team sign in</Link>
          {user ? (
            <button
              type="button"
              disabled={logout.isPending}
              onClick={() =>
                logout.mutate(undefined, { onSuccess: () => router.replace('/company/login') })
              }
            >
              {logout.isPending ? 'Signing out…' : 'Sign out'}
            </button>
          ) : (
            <Link
              href="/company/login"
              aria-current={pathname === '/company/login' ? 'page' : undefined}
            >
              Company sign in
            </Link>
          )}
        </nav>
      </header>
      {logout.isError ? (
        <p role="alert" className={styles.notice}>
          Unable to sign out. Please try again.
        </p>
      ) : null}
      <main id="main-content" tabIndex={-1} className={styles.main}>
        {children}
      </main>
      <footer className={styles.footer}>
        <Link href="/privacy">Privacy policy</Link>
        <Link href="/terms">Terms of service</Link>
        <Link href="/contact">Contact Jobs Lounge</Link>
      </footer>
    </div>
  )
}
