'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { loginUser } from '@/api/auth'
import { registerEmployer } from '@/api/organizations'
import { useUser } from '@/hooks/useUsers'
import { usePlatformSettings } from '@/components/PlatformSettingsProvider'
import { landingPageForRole, safeNextPath } from '@/utils/authRouting'
import styles from './Company.module.css'

export default function CompanyAuthForm({
  register = false,
  nextPath,
}: {
  register?: boolean
  nextPath?: string
}) {
  const user = useUser()
  const router = useRouter()
  const cache = useQueryClient()
  const settings = usePlatformSettings()
  const [visible, setVisible] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const mutation = useMutation({
    mutationFn: async (form: FormData) => {
      const email = String(form.get('email') || '').trim()
      const password = String(form.get('password') || '')
      if (!register) return loginUser({ email, password })
      if (new TextEncoder().encode(password).length > 72)
        throw new Error('Password must not exceed 72 bytes. Use a shorter password.')
      return registerEmployer({
        firstName: String(form.get('firstName') || ''),
        lastName: String(form.get('lastName') || ''),
        telephone: String(form.get('telephone') || ''),
        email,
        password,
      })
    },
    onSuccess: (account) => {
      cache.removeQueries()
      router.replace(
        ['user', 'employer'].includes(account.role)
          ? safeNextPath(nextPath, 'company') || '/company'
          : landingPageForRole(account.role),
      )
    },
    onError: () => queueMicrotask(() => errorRef.current?.focus()),
  })
  const signedIn = user.data
  return (
    <div className={styles.auth}>
      <section className={styles.authForm} aria-labelledby="company-auth-heading">
        <h1 id="company-auth-heading" className={styles.title}>
          {register ? 'Request company access' : 'Company sign in'}
        </h1>
        <p className={styles.subtitle}>
          {register
            ? 'Create your account, verify your email, then tell us about your company. MCC reviews each request.'
            : 'Use your Jobs Lounge account to view your companies and access requests.'}
        </p>
        {user.isPending ? (
          <p role="status" className={styles.notice}>
            Checking your account…
          </p>
        ) : user.isError ? (
          <p role="alert" className={styles.notice}>
            Unable to check your account.{' '}
            <button type="button" onClick={() => void user.refetch()}>
              Try again
            </button>
          </p>
        ) : signedIn ? (
          <div className={styles.notice}>
            <p>
              Signed in as {signedIn.email}.{' '}
              {signedIn.role === 'user'
                ? 'Your candidate profile and applications stay unchanged.'
                : ''}
            </p>
            <Link
              className={styles.button}
              href={
                ['user', 'employer'].includes(signedIn.role)
                  ? '/company'
                  : landingPageForRole(signedIn.role)
              }
            >
              {['user', 'employer'].includes(signedIn.role)
                ? 'Continue to company access'
                : 'Open MCC workspace'}
            </Link>
            <p className="mt-3">To use a different account, sign out first.</p>
          </div>
        ) : register && !settings.companyRegistrationEnabled ? (
          <div className={styles.notice} role="status">
            Company registration is currently paused. Existing accounts can still{' '}
            <Link href="/company/login" className="underline">
              sign in
            </Link>
            .
          </div>
        ) : (
          <>
            {register ? (
              <p className={styles.notice}>
                Already have a candidate account?{' '}
                <Link href="/company/login" className="font-semibold underline">
                  Sign in with it
                </Link>
                . Do not create a second account.
              </p>
            ) : null}
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault()
                mutation.mutate(new FormData(event.currentTarget))
              }}
              aria-busy={mutation.isPending}
            >
              {register ? (
                <div className={styles.fields}>
                  <label className={styles.field}>
                    First name
                    <input name="firstName" autoComplete="given-name" required maxLength={80} />
                  </label>
                  <label className={styles.field}>
                    Last name
                    <input name="lastName" autoComplete="family-name" required maxLength={80} />
                  </label>
                  <label className={`${styles.field} ${styles.full}`}>
                    Telephone
                    <input name="telephone" type="tel" autoComplete="tel" required maxLength={30} />
                  </label>
                </div>
              ) : null}
              <label className={styles.field}>
                Email address
                <input name="email" type="email" autoComplete="email" required maxLength={254} />
              </label>
              <label className={styles.field}>
                Password
                <input
                  name="password"
                  type={visible ? 'text' : 'password'}
                  autoComplete={register ? 'new-password' : 'current-password'}
                  required
                  minLength={register ? 8 : 1}
                />
              </label>
              <button
                type="button"
                className="w-fit text-sm underline"
                aria-pressed={visible}
                onClick={() => setVisible((current) => !current)}
              >
                {visible ? 'Hide password' : 'Show password'}
              </button>
              {!register ? (
                <Link href="/forgot-password?area=company" className="text-sm underline">
                  Forgot password?
                </Link>
              ) : null}
              {mutation.isError ? (
                <p
                  ref={errorRef}
                  tabIndex={-1}
                  role="alert"
                  className={`${styles.notice} ${styles.error}`}
                >
                  {mutation.error.message}
                </p>
              ) : null}
              <button className={styles.button} disabled={mutation.isPending} type="submit">
                {mutation.isPending
                  ? register
                    ? 'Creating account…'
                    : 'Signing in…'
                  : register
                    ? 'Create account and verify email'
                    : 'Sign in'}
              </button>
            </form>
            <p className="mt-6 text-sm">
              {register ? 'Already registered?' : 'New to Jobs Lounge?'}{' '}
              <Link
                href={register ? '/company/login' : '/company/register'}
                className="font-semibold underline"
              >
                {register ? 'Company sign in' : 'Request company access'}
              </Link>
            </p>
          </>
        )}
        <p className="mt-6 text-sm leading-5 text-slate-600">
          Approved pilot access is free with no automatic expiry. Job posting and recruitment tools
          are not available in the company workspace yet.
        </p>
      </section>
      <aside className={styles.art} aria-hidden="true">
        <div>
          <h2 className={styles.title}>
            Great hires.
            <br />
            Stronger teams.
          </h2>
          <p className="mt-4">A company space, built around your team.</p>
        </div>
        <Image src="/employers/hero-team.webp" width={768} height={512} alt="" priority />
      </aside>
    </div>
  )
}
