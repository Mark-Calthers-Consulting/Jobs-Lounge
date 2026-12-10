'use client'

import Link from 'next/link'
import { useState } from 'react'
import { PiArrowRight, PiBookOpen, PiGridFour, PiListBullets, PiArrowClockwise } from 'react-icons/pi'

import ArticleCover from '@/components/ArticleCover'
import CareerInsightsHero from '@/components/CareerInsightsHero'
import CareerInsightsNextStep from '@/components/CareerInsightsNextStep'
import PaginationControls from '@/components/PaginationControls'
import { usePlatformSettings } from '@/components/PlatformSettingsProvider'
import { useGetBlogPosts } from '@/hooks/useBlog'
import type { BlogPostSummary } from '@/types/types'
import { formatDateInTimeZone } from '@/utils/dateTime'

import styles from './CareerInsightsListing.module.css'

type ListingView = 'grid' | 'list'

const publishedDate = (post: BlogPostSummary) => post.publishedAt || post.createdAt

const ArticleMetadata = ({ post }: { post: BlogPostSummary }) => {
  const { timeZone } = usePlatformSettings()
  const date = publishedDate(post)
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
      <span className="rounded-md bg-[#eef3fb] px-2 py-1 font-semibold text-[#184aa2]">{post.category}</span>
      <time dateTime={date} className="whitespace-nowrap">
        {formatDateInTimeZone(date, timeZone, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })}
      </time>
    </div>
  )
}

const ArticleGridCard = ({ post, priority }: { post: BlogPostSummary; priority: boolean }) => (
  <article className={`${styles.article} min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white hover:border-[#a9bddb]`}>
    <Link href={`/blog/${post.slug}`} aria-labelledby={`article-${post._id}`} className="group flex h-full flex-col rounded-xl focus-visible:outline-[#184aa2] focus-visible:-outline-offset-4">
      <ArticleCover
        post={post}
        sizes="(min-width: 1280px) 389px, (min-width: 1024px) 31vw, (min-width: 768px) 46vw, 100vw"
        priority={priority}
        className="aspect-[16/9]"
      />
      <div className="flex flex-1 flex-col p-4 sm:p-6">
        <ArticleMetadata post={post} />
        <h3 id={`article-${post._id}`} className="mt-4 line-clamp-2 text-balance text-xl font-semibold text-[#101A35] group-hover:text-[#184aa2]">
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-pretty text-sm text-slate-600">{post.excerpt}</p>
        <span className="mt-auto inline-flex items-center justify-between gap-3 pt-6 text-sm font-semibold text-[#184aa2]">
          Read article <PiArrowRight aria-hidden="true" data-article-arrow="" className="text-lg" />
        </span>
      </div>
    </Link>
  </article>
)

const ArticleListRow = ({ post, priority }: { post: BlogPostSummary; priority: boolean }) => (
  <article className={`${styles.article} min-w-0 rounded-xl border border-slate-200 bg-white hover:border-[#a9bddb]`}>
    <Link href={`/blog/${post.slug}`} aria-labelledby={`article-${post._id}`} className="group grid gap-4 rounded-xl p-4 focus-visible:outline-[#184aa2] md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6 md:p-6">
      <ArticleCover
        post={post}
        sizes="(min-width: 768px) 256px, 100vw"
        priority={priority}
        className="aspect-[16/9] rounded-lg"
      />
      <div className="min-w-0 self-center">
        <ArticleMetadata post={post} />
        <h3 id={`article-${post._id}`} className="mt-3 text-balance text-xl font-semibold text-[#101A35] group-hover:text-[#184aa2] sm:text-2xl">
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-3 max-w-3xl text-pretty text-sm text-slate-600 sm:text-base">
          {post.excerpt}
        </p>
        <span className="mt-4 inline-flex items-center gap-3 text-sm font-semibold text-[#184aa2]">
          Read article <PiArrowRight aria-hidden="true" data-article-arrow="" className="text-lg" />
        </span>
      </div>
    </Link>
  </article>
)

const ListingSkeleton = ({ view }: { view: ListingView }) => (
  <div
    role="status"
    aria-label="Loading career insights"
    className={view === 'grid' ? 'grid gap-6 md:grid-cols-2 lg:grid-cols-3' : 'space-y-4'}
  >
    {Array.from({ length: view === 'grid' ? 6 : 4 }, (_, index) => (
      <div
        key={index}
        className={view === 'grid'
          ? 'overflow-hidden rounded-xl border border-slate-200'
          : 'grid gap-4 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[16rem_minmax(0,1fr)] md:p-6'}
      >
        <div className="aspect-video animate-pulse rounded-lg bg-slate-100" />
        <div className={view === 'grid' ? 'space-y-3 p-4 sm:p-6' : 'space-y-3 self-center'}>
          <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
          <div className="h-6 w-4/5 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    ))}
    <span className="sr-only">Loading articles…</span>
  </div>
)

const CareerInsightsListing = () => {
  const [page, setPage] = useState(1)
  const [view, setView] = useState<ListingView>('grid')
  const { data, isLoading, isError, refetch } = useGetBlogPosts(page)
  const total = data?.pagination.total || 0

  return (
    <div className="bg-[#fbfcfe] font-sans">
      <CareerInsightsHero />

      <section aria-labelledby="career-articles-heading" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="career-articles-heading" className="text-2xl font-semibold text-[#101A35]">Latest articles</h2>
            <p className="mt-2 text-sm text-slate-500" aria-live="polite">
              {isLoading ? 'Loading articles…' : isError ? 'Articles could not be loaded' : `${total} ${total === 1 ? 'article' : 'articles'} to help you move forward`}
            </p>
          </div>
          <div className="inline-flex w-fit rounded-lg border border-slate-300 bg-white p-1" role="group" aria-label="Article layout">
            {([
              { value: 'grid' as const, label: 'Grid', icon: PiGridFour },
              { value: 'list' as const, label: 'List', icon: PiListBullets },
            ]).map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-label={`${label} view`}
                aria-pressed={view === value}
                title={`${label} view`}
                onClick={() => setView(value)}
                className={`${styles.action} inline-flex min-h-10 items-center justify-center gap-2 rounded px-3 py-2 text-sm font-semibold focus-visible:outline-[#184aa2] ${
                  view === value ? 'bg-[#101A35] text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-[#101A35]'
                }`}
              >
                <Icon aria-hidden="true" className="text-lg" /> {label}
              </button>
            ))}
          </div>
          <p className="sr-only" aria-live="polite">{view === 'grid' ? 'Grid view selected' : 'List view selected'}</p>
        </div>

        {isLoading ? <ListingSkeleton view={view} /> : null}
        {isError ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-white px-4 py-12 text-center">
            <h2 className="text-lg font-bold text-slate-950">Career insights are unavailable right now.</h2>
            <p className="mt-2 text-sm text-slate-600">Please try loading the articles again.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className={`${styles.action} mt-6 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#184aa2] px-3 py-2 text-base font-semibold text-white hover:bg-[#123a82]`}
            >
              <PiArrowClockwise aria-hidden="true" /> Try again
            </button>
          </div>
        ) : null}
        {!isLoading && !isError && data?.data.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-16 text-center">
            <PiBookOpen aria-hidden="true" className="mx-auto text-3xl text-slate-400" />
            <h2 className="mt-4 text-xl font-bold text-[#101A35]">New guidance is on the way</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              Check back soon for practical career articles and workplace insights.
            </p>
          </div>
        ) : null}
        {!isLoading && !isError && data?.data.length ? (
          <div
            aria-label="Career insight articles"
            className={view === 'grid'
              ? 'grid gap-6 md:grid-cols-2 lg:grid-cols-3'
              : 'space-y-4'}
          >
            {data.data.map((post, index) => view === 'grid'
              ? <ArticleGridCard key={post._id} post={post} priority={page === 1 && index < 3} />
              : <ArticleListRow key={post._id} post={post} priority={page === 1 && index === 0} />)}
          </div>
        ) : null}

        {!isLoading && !isError ? (
          <div className="mt-8 [&_nav]:flex-col [&_nav]:px-0 sm:[&_nav]:flex-row">
            <PaginationControls pagination={data?.pagination} onPageChange={setPage} />
          </div>
        ) : null}
      </section>
      <CareerInsightsNextStep />
    </div>
  )
}

export default CareerInsightsListing
