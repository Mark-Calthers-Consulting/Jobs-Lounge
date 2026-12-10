// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createBlogPost, updateBlogPost } from './blog'
import { csrfFetch } from './csrf'
import { BlogSaveUnconfirmedError, type BlogSaveAttempt, type BlogUploadProgress } from './blogUpload'

vi.mock('./csrf', () => ({ csrfFetch: vi.fn() }))
const fetch = vi.mocked(csrfFetch)
const success = (data: unknown, status = 200) => new Response(JSON.stringify({ status: 'success', data }), { status, headers: { 'Content-Type': 'application/json' } })
const post = { _id: 'saved-article', title: 'A practical CV guide', status: 'Draft' }
const payload = { title: post.title, slug: 'practical-cv-guide', excerpt: '', category: 'General' as const, content: '## Your CV\n\nDescribe your relevant experience.', status: 'Draft' as const }
const isChunk = (url: unknown) => String(url).includes('/chunks/')

describe('chunked article saves', () => {
  beforeEach(() => { fetch.mockReset() })
  afterEach(() => vi.useRealTimers())

  it.each([77_000, 1_700_000, 5 * 1024 * 1024])('transfers a %i-byte cover without any request exceeding 64 KiB', async (size) => {
    const chunks: Blob[] = []
    let contentType = ''
    const progress: BlogUploadProgress[] = []
    fetch.mockImplementation(async (url, init) => {
      if (isChunk(url)) { chunks[Number(String(url).split('/').at(-1))] = init?.body as Blob; return success(null) }
      if (String(url).endsWith('/complete')) return success(post, 201)
      const start = JSON.parse(String(init?.body))
      contentType = start.contentType
      expect(new TextEncoder().encode(String(init?.body)).length).toBeLessThan(64 * 1024)
      return success({ id: 'session', chunkBytes: 64 * 1024 }, 201)
    })
    const file = new File([new Uint8Array(size)], 'cover.png', { type: 'image/png' })
    expect(await createBlogPost({ ...payload, coverImageFile: file, onUploadProgress: (value) => progress.push(value) })).toEqual(post)
    expect(chunks.every((chunk) => chunk.size <= 64 * 1024)).toBe(true)
    const reconstructed = await new Response(new Blob(chunks), { headers: { 'Content-Type': contentType } }).formData()
    expect((reconstructed.get('coverImage') as File).size).toBe(size)
    expect(String(reconstructed.get('content')).replaceAll('\r\n', '\n')).toBe(payload.content)
    expect(reconstructed.has('onUploadProgress')).toBe(false)
    expect(progress[0].stage).toBe('preparing')
    expect(progress.at(-1)).toEqual({ stage: 'saving', percent: 100 })
    const percentages = progress.filter((value) => value.stage === 'uploading').map((value) => value.percent)
    expect(percentages).toEqual([...percentages].sort((a, b) => a - b))
  })

  it('chunks long UTF-8 text even when no cover is attached and preserves update version/removal', async () => {
    const chunks: Blob[] = []
    let start: { mode: string; postId: string; contentType: string }
    fetch.mockImplementation(async (url, init) => {
      if (isChunk(url)) { chunks[Number(String(url).split('/').at(-1))] = init?.body as Blob; return success(null) }
      if (String(url).endsWith('/complete')) return success(post)
      start = JSON.parse(String(init?.body))
      return success({ id: 'session', chunkBytes: 64 * 1024 })
    })
    await updateBlogPost({ postId: 'existing', version: 4, content: '界'.repeat(100_000), removeCoverImage: true })
    expect(start!.mode).toBe('update')
    expect(start!.postId).toBe('existing')
    const form = await new Response(new Blob(chunks), { headers: { 'Content-Type': start!.contentType } }).formData()
    expect(form.get('content')).toBe('界'.repeat(100_000))
    expect(form.get('version')).toBe('4')
    expect(form.get('removeCoverImage')).toBe('true')
    expect(form.has('postId')).toBe(false)
    expect(chunks.length).toBeGreaterThan(1)
  })

  it('rejects unsupported and oversized covers before starting a session', async () => {
    await expect(createBlogPost({ ...payload, coverImageFile: new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'too-large.png', { type: 'image/png' }) })).rejects.toThrow(/5MB/)
    await expect(createBlogPost({ ...payload, coverImageFile: new File(['x'], 'unsupported.gif', { type: 'image/gif' }) })).rejects.toThrow(/JPEG/)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('cancels an incomplete upload when a chunk fails and keeps the source file intact', async () => {
    const attempt: BlogSaveAttempt = {}
    fetch.mockImplementation(async (url, init) => {
      if (isChunk(url)) throw new Error('Connection failed')
      if (init?.method === 'DELETE') return success(null)
      return success({ id: 'session', chunkBytes: 64 * 1024 })
    })
    const file = new File(['image'], 'cover.png', { type: 'image/png' })
    await expect(createBlogPost({ ...payload, coverImageFile: file, saveAttempt: attempt })).rejects.toThrow('Connection failed')
    expect(fetch.mock.calls.some(([url, init]) => String(url).endsWith('/session') && init?.method === 'DELETE')).toBe(true)
    expect(fetch.mock.calls.some(([url]) => String(url).endsWith('/complete'))).toBe(false)
    expect(attempt.id).toBeUndefined()
    expect(file.size).toBe(5)
  })

  it('bounds an unresponsive request even when CSRF initialization never resolves', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    fetch.mockImplementation(() => new Promise(() => {}))
    const operation = createBlogPost(payload)
    const rejected = expect(operation).rejects.toThrow(/upload timed out/i)
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
    await vi.advanceTimersByTimeAsync(20_001)
    await rejected
  })

  it('recovers a lost completion response from the receipt without resubmitting the article', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    fetch.mockImplementation(async (url, init) => {
      if (isChunk(url)) return success(null)
      if (String(url).endsWith('/complete')) return new Promise(() => {})
      if (init?.method === 'GET') return success({ state: 'completed', result: { status: 'success', data: post } })
      return success({ id: 'session', chunkBytes: 64 * 1024 })
    })
    const operation = createBlogPost(payload)
    await vi.waitFor(() => expect(fetch.mock.calls.some(([url]) => String(url).endsWith('/complete'))).toBe(true))
    await vi.advanceTimersByTimeAsync(90_001)
    expect(await operation).toEqual(post)
    expect(fetch.mock.calls.filter(([url]) => String(url).endsWith('/complete'))).toHaveLength(1)
    expect(fetch.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
  })

  it('retains an uncertain save and checks the same session on retry, never creating a duplicate', async () => {
    const attempt: BlogSaveAttempt = {}
    let state = 'processing'
    fetch.mockImplementation(async (url, init) => {
      if (isChunk(url)) return success(null)
      if (String(url).endsWith('/complete')) throw new Error('Network failed after save')
      if (init?.method === 'GET') return success({ state, ...(state === 'completed' ? { result: { status: 'success', data: post } } : {}) })
      return success({ id: 'session', chunkBytes: 64 * 1024 })
    })
    await expect(createBlogPost({ ...payload, saveAttempt: attempt })).rejects.toBeInstanceOf(BlogSaveUnconfirmedError)
    expect(attempt.id).toBe('session')
    expect(attempt.completionStarted).toBe(true)
    state = 'completed'
    expect(await createBlogPost({ ...payload, saveAttempt: attempt })).toEqual(post)
    expect(fetch.mock.calls.filter(([url]) => String(url).endsWith('/uploads'))).toHaveLength(1)
    expect(fetch.mock.calls.filter(([url]) => String(url).endsWith('/complete'))).toHaveLength(1)
  })

  it('does not overwrite newer form edits when an earlier save is recovered', async () => {
    const attempt: BlogSaveAttempt = {}
    fetch.mockImplementation(async (url, init) => {
      if (isChunk(url)) return success(null)
      if (String(url).endsWith('/complete')) return success(post)
      if (init?.method === 'GET') return success({ state: 'completed', result: { status: 'success', data: post } })
      return success({ id: 'session', chunkBytes: 64 * 1024 })
    })
    await createBlogPost({ ...payload, saveAttempt: attempt })
    await expect(createBlogPost({ ...payload, title: 'New unsaved changes', saveAttempt: attempt })).rejects.toMatchObject({ savedPostId: post._id })
    expect(fetch.mock.calls.filter(([url]) => String(url).endsWith('/uploads'))).toHaveLength(1)
  })

  it('resends idempotent chunks when an incomplete save remains open', async () => {
    const attempt: BlogSaveAttempt = {}
    let completes = 0
    fetch.mockImplementation(async (url, init) => {
      if (isChunk(url)) return success(null)
      if (String(url).endsWith('/complete')) {
        completes += 1
        if (completes === 1) return new Response(JSON.stringify({ status: 'error', code: 'BLOG_UPLOAD_INCOMPLETE', message: 'Upload incomplete' }), { status: 409 })
        return success(post)
      }
      if (init?.method === 'GET') return success({ state: 'open' })
      return success({ id: 'session', chunkBytes: 64 * 1024 })
    })
    await expect(createBlogPost({ ...payload, saveAttempt: attempt })).rejects.toThrow('Upload incomplete')
    expect(await createBlogPost({ ...payload, saveAttempt: attempt })).toEqual(post)
    expect(fetch.mock.calls.filter(([url]) => String(url).endsWith('/uploads'))).toHaveLength(1)
    expect(fetch.mock.calls.filter(([url]) => isChunk(url))).toHaveLength(2)
  })

  it('preserves authentication errors rather than reporting an unknown save outcome', async () => {
    fetch.mockImplementation(async (url) => {
      if (isChunk(url)) return success(null)
      if (String(url).endsWith('/complete')) return new Response(JSON.stringify({ status: 'error', code: 'AUTH_REQUIRED', message: 'Sign in again' }), { status: 401 })
      return success({ id: 'session', chunkBytes: 64 * 1024 })
    })
    await expect(createBlogPost(payload)).rejects.toMatchObject({ code: 'AUTH_REQUIRED', message: 'Sign in again' })
    expect(fetch.mock.calls.some(([, init]) => init?.method === 'GET')).toBe(false)
  })

  it('does not replace edited form data if the first receipt lookup fails but the second recovers an earlier save', async () => {
    const attempt: BlogSaveAttempt = {}
    fetch.mockImplementation(async (url) => isChunk(url) ? success(null) : String(url).endsWith('/complete') ? success(post) : success({ id: 'session', chunkBytes: 64 * 1024 }))
    await createBlogPost({ ...payload, saveAttempt: attempt })
    let checks = 0
    fetch.mockImplementation(async (_url, init) => {
      if (init?.method === 'GET' && checks++ === 0) throw new Error('Temporary connection failure')
      return success({ state: 'completed', result: { status: 'success', data: post } })
    })
    await expect(createBlogPost({ ...payload, title: 'New unsaved title', saveAttempt: attempt })).rejects.toMatchObject({ savedPostId: post._id })
  })
})
