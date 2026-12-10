import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import BlogEditor from './BlogEditor'
import { toast } from 'sonner'
import { BlogSaveUnconfirmedError, type BlogWriteOptions } from '@/api/blogUpload'
import * as blogUpload from '@/api/blogUpload'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

const { createPost, updatePost, deletePost } = vi.hoisted(() => ({
  createPost: {
    isPending: false,
    error: null,
    mutateAsync: vi.fn(),
  },
  updatePost: {
    isPending: false,
    error: null,
    mutateAsync: vi.fn(),
  },
  deletePost: {
    isPending: false,
    error: null,
    mutateAsync: vi.fn(),
  },
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
}))

vi.mock('@/hooks/useBlog', () => ({
  useAdminBlogPost: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateBlogPost: () => createPost,
  useUpdateBlogPost: () => updatePost,
  useDeleteBlogPost: () => deletePost,
}))

describe('BlogEditor clear form', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })
  afterEach(() => vi.restoreAllMocks())

  it('requires confirmation before clearing every article field', () => {
    render(<BlogEditor />)

    const title = screen.getByLabelText(/Title/)
    const category = screen.getByLabelText(/Category/)
    const excerpt = screen.getByLabelText('Excerpt')
    const content = screen.getByLabelText(/Article content/)

    fireEvent.change(title, { target: { value: 'A useful article' } })
    fireEvent.change(category, { target: { value: 'Career growth' } })
    fireEvent.change(excerpt, { target: { value: 'A concise introduction.' } })
    fireEvent.change(content, { target: { value: '## Start here\n\nUseful guidance.' } })

    fireEvent.click(screen.getByRole('button', { name: 'Clear form' }))
    const dialog = screen.getByRole('dialog', { name: 'Clear article form?' })

    expect(title).toHaveValue('A useful article')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(title).toHaveValue('A useful article')

    fireEvent.click(screen.getByRole('button', { name: 'Clear form' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Clear form' }))

    expect(title).toHaveValue('')
    expect(category).toHaveValue('General')
    expect(excerpt).toHaveValue('')
    expect(content).toHaveValue('')
    expect(screen.getByLabelText('URL slug')).toHaveValue('')
  })

  it('shows accessible upload progress and prevents duplicate saves while uploading', async () => {
    let finish: (value: unknown) => void = () => {}
    createPost.mutateAsync.mockImplementationOnce((input: BlogWriteOptions) => {
      input.onUploadProgress?.({ stage: 'uploading', percent: 47 })
      return new Promise((resolve) => { finish = resolve })
    })
    render(<BlogEditor />)
    fireEvent.change(screen.getByLabelText(/Title/), { target: { value: 'A practical CV guide' } })
    fireEvent.change(screen.getByLabelText(/Article content/), { target: { value: 'Relevant guidance.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }))
    expect(screen.getByRole('status')).toHaveTextContent('Uploading article · 47%')
    expect(screen.getByRole('progressbar', { name: 'Article upload progress' })).toHaveAttribute('value', '47')
    expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled()
    expect(screen.getByLabelText(/Article content/)).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }))
    expect(createPost.mutateAsync).toHaveBeenCalledTimes(1)
    await act(async () => finish({ _id: 'saved', title: 'A practical CV guide', slug: 'practical-cv-guide', excerpt: '', category: 'General', content: 'Relevant guidance.', status: 'Published' }))
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('keeps the form and shows an inline error when an upload fails', async () => {
    createPost.mutateAsync.mockRejectedValueOnce(new Error('The upload timed out. Your form has been kept.'))
    render(<BlogEditor />)
    fireEvent.change(screen.getByLabelText(/Title/), { target: { value: 'A practical CV guide' } })
    fireEvent.change(screen.getByLabelText(/Article content/), { target: { value: 'Relevant guidance.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The upload timed out')
    expect(screen.getByLabelText(/Title/)).toHaveValue('A practical CV guide')
    expect(screen.getByLabelText(/Article content/)).toHaveValue('Relevant guidance.')
    expect(screen.getByRole('button', { name: 'Save Draft' })).toBeEnabled()
    expect(toast.success).not.toHaveBeenCalled()
  })

  it('checks an uncertain save read-only using the original session instead of resubmitting', async () => {
    createPost.mutateAsync.mockRejectedValueOnce(new BlogSaveUnconfirmedError('The save could not yet be confirmed.'))
    const check = vi.spyOn(blogUpload, 'checkArticleSave').mockResolvedValue({ state: 'processing' })
    render(<BlogEditor />)
    fireEvent.change(screen.getByLabelText(/Title/), { target: { value: 'A practical CV guide' } })
    fireEvent.change(screen.getByLabelText(/Article content/), { target: { value: 'Relevant guidance.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Check save status' }))
    await waitFor(() => expect(check).toHaveBeenCalledTimes(1))
    expect(createPost.mutateAsync).toHaveBeenCalledTimes(1)
    expect(check).toHaveBeenCalledWith(createPost.mutateAsync.mock.calls[0][0].saveAttempt)
  })

  it('links to a recovered article without discarding subsequent form edits', async () => {
    createPost.mutateAsync.mockRejectedValueOnce(new BlogSaveUnconfirmedError('The save could not yet be confirmed.'))
    vi.spyOn(blogUpload, 'checkArticleSave').mockResolvedValue({ state: 'completed', result: { status: 'success', data: { _id: 'saved-article' } as never } })
    render(<BlogEditor />)
    fireEvent.change(screen.getByLabelText(/Title/), { target: { value: 'Original title' } })
    fireEvent.change(screen.getByLabelText(/Article content/), { target: { value: 'Relevant guidance.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }))
    await screen.findByRole('button', { name: 'Check save status' })
    fireEvent.change(screen.getByLabelText(/Title/), { target: { value: 'New unsaved title' } })
    fireEvent.click(screen.getByRole('button', { name: 'Check save status' }))
    expect(await screen.findByRole('link', { name: 'Open saved article' })).toHaveAttribute('href', '/admin-center/blog/saved-article/edit')
    expect(screen.getByLabelText(/Title/)).toHaveValue('New unsaved title')
    expect(createPost.mutateAsync).toHaveBeenCalledTimes(1)
  })
})
