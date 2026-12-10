/* eslint-disable @next/next/no-img-element */
import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CareerInsightsListing from './CareerInsightsListing'

const useGetBlogPosts = vi.fn()

vi.mock('@/hooks/useBlog', () => ({
  useGetBlogPosts: (...args: unknown[]) => useGetBlogPosts(...args),
}))
vi.mock('@/components/PlatformSettingsProvider', () => ({
  usePlatformSettings: () => ({ timeZone: 'Africa/Lagos' }),
}))
vi.mock('next/image', () => ({
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}))

const response = {
  data: [{
    _id: 'post-1',
    title: 'Write a stronger CV',
    slug: 'write-a-stronger-cv',
    excerpt: 'Practical ways to make your experience easier for recruiters to understand.',
    category: 'CV & applications',
    status: 'Published',
    postedBy: { name: 'Jobs Lounge team' },
    publishedAt: '2026-07-01T10:00:00.000Z',
    createdAt: '2026-06-30T10:00:00.000Z',
    updatedAt: '2026-07-01T10:00:00.000Z',
  }],
  pagination: {
    page: 1,
    limit: 20,
    total: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  },
}

describe('career insights listing', () => {
  beforeEach(() => {
    useGetBlogPosts.mockReturnValue({
      data: response,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
  })

  it('defaults to Grid and provides an accessible List view control', () => {
    render(<CareerInsightsListing />)
    const grid = screen.getByRole('button', { name: 'Grid view' })
    const list = screen.getByRole('button', { name: 'List view' })
    expect(grid).toHaveAttribute('aria-pressed', 'true')
    expect(list).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(list)
    expect(grid).toHaveAttribute('aria-pressed', 'false')
    expect(list).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('List view selected')).toBeInTheDocument()
  })

  it('renders article metadata and excerpt without showing the author on cards', () => {
    render(<CareerInsightsListing />)
    expect(screen.getAllByText('CV & applications')).not.toHaveLength(0)
    expect(screen.getByText(/Practical ways/)).toBeInTheDocument()
    expect(screen.queryByText('By Jobs Lounge team')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Write a stronger CV/ }))
      .toHaveAttribute('href', '/blog/write-a-stronger-cv')
    fireEvent.click(screen.getByRole('button', { name: 'List view' }))
    expect(screen.getByRole('link', { name: 'Write a stronger CV' }))
      .toHaveAttribute('href', '/blog/write-a-stronger-cv')
    expect(screen.queryByText('Jobs Lounge team')).not.toBeInTheDocument()
  })

  it('introduces the page with a decorative local hero and a working vacancies link', () => {
    render(<CareerInsightsListing />)
    expect(screen.queryByText('Career insights', { exact: true })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Make your next career move count.' })).toBeInTheDocument()
    const hero = screen.getByAltText('')
    expect(hero).toHaveAttribute('src', '/career-insights-hero.webp')
    expect(hero.closest('[aria-hidden="true"]')).not.toBeNull()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Browse vacancies/ })).toHaveAttribute('href', '/vacancies')
  })

  it('preserves pagination when switching layouts and keeps the correct article links', () => {
    useGetBlogPosts.mockImplementation((page: number) => ({
      data: {
        ...response,
        data: response.data.map((post) => ({
          ...post,
          _id: `post-${page}`,
          title: page === 1 ? post.title : 'Prepare for your next interview',
          slug: page === 1 ? post.slug : 'prepare-for-your-next-interview',
        })),
        pagination: { ...response.pagination, page, total: 21, totalPages: 2, hasNextPage: page < 2, hasPreviousPage: page > 1 },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    }))
    render(<CareerInsightsListing />)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(useGetBlogPosts).toHaveBeenLastCalledWith(2)
    fireEvent.click(screen.getByRole('button', { name: 'List view' }))
    expect(useGetBlogPosts).toHaveBeenLastCalledWith(2)
    expect(screen.getByRole('link', { name: 'Prepare for your next interview' }))
      .toHaveAttribute('href', '/blog/prepare-for-your-next-interview')
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(useGetBlogPosts).toHaveBeenLastCalledWith(1)
    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows loading placeholders in either layout without exposing stale pagination', () => {
    useGetBlogPosts.mockReturnValue({
      data: { ...response, pagination: { ...response.pagination, totalPages: 2, hasNextPage: true } },
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    })
    render(<CareerInsightsListing />)
    expect(screen.getByRole('status', { name: 'Loading career insights' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'List view' }))
    expect(screen.getByRole('status', { name: 'Loading career insights' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Write a stronger CV' })).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument()
  })

  it('offers a retry and does not present a failed request as an empty article collection', () => {
    const refetch = vi.fn()
    useGetBlogPosts.mockReturnValue({ data: undefined, isLoading: false, isError: true, refetch })
    render(<CareerInsightsListing />)
    expect(within(screen.getByRole('alert')).getByText('Career insights are unavailable right now.')).toBeInTheDocument()
    expect(screen.queryByText(/^0 articles/)).not.toBeInTheDocument()
    expect(screen.queryByText('New guidance is on the way')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetch).toHaveBeenCalledOnce()
  })

  it('preserves complete accessible article titles even when card text is visually clamped', () => {
    const title = 'How to explain a career break clearly and confidently when applying for your next opportunity'
    useGetBlogPosts.mockReturnValue({
      data: { ...response, data: [{ ...response.data[0], title }] },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    render(<CareerInsightsListing />)
    expect(screen.getByRole('link', { name: title })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument()
  })

  it('shows a purposeful zero-post state', () => {
    useGetBlogPosts.mockReturnValue({
      data: { ...response, data: [], pagination: { ...response.pagination, total: 0 } },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    render(<CareerInsightsListing />)
    expect(screen.getByRole('heading', { name: 'New guidance is on the way' })).toBeInTheDocument()
  })
})
