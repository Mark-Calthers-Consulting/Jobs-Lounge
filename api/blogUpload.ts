import type { ApiSuccess, BlogPost } from '@/types/types'
import { apiPath } from './base'
import { csrfFetch } from './csrf'
import { ApiError, readApiResponse } from './errors'
import { validateBlogCoverFile } from '@/utils/blog'

const CHUNK_BYTES = 64 * 1024
const MAX_REQUEST_BYTES = 5 * 1024 * 1024 + 512 * 1024

export type BlogUploadProgress = {
  stage: 'preparing' | 'uploading' | 'saving' | 'checking'
  percent: number
}
export type BlogSaveAttempt = {
  id?: string
  inputKey?: string
  file?: File
  body?: Blob
  completionStarted?: boolean
}
export type BlogWriteOptions = {
  onUploadProgress?: (progress: BlogUploadProgress) => void
  saveAttempt?: BlogSaveAttempt
}

class SaveTimeout extends Error {}

// Bound CSRF initialization, fetch and response decoding, not only the network
// request after a token has been obtained. Aborted requests cannot start later.
const request = async <T>(path: string, init: RequestInit, timeout: number, signal?: AbortSignal): Promise<T> => {
  const controller = new AbortController()
  const abort = () => controller.abort(signal?.reason)
  if (signal?.aborted) abort()
  else signal?.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(() => controller.abort(new SaveTimeout('Article request timed out')), timeout)
  let rejectAborted: () => void = () => {}
  const interrupted = new Promise<never>((_resolve, reject) => {
    rejectAborted = () => reject(controller.signal.reason)
    controller.signal.addEventListener('abort', rejectAborted, { once: true })
    if (controller.signal.aborted) rejectAborted()
  })
  try {
    return await Promise.race([
      csrfFetch(apiPath(path), { ...init, signal: controller.signal })
        .then((response) => readApiResponse<T>(response, 'Unable to save the article. Your form has been kept.')),
      interrupted,
    ])
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
    controller.signal.removeEventListener('abort', rejectAborted)
  }
}

type SaveReceipt = { state: 'open' | 'processing' | 'completed'; retryable?: boolean; result?: ApiSuccess<BlogPost> }
const uploadPath = (id: string) => `/admin/blog/uploads/${encodeURIComponent(id)}`
const readReceipt = (id: string) => request<ApiSuccess<SaveReceipt>>(uploadPath(id), { method: 'GET', cache: 'no-store' }, 10_000)

export const checkArticleSave = async (attempt: BlogSaveAttempt): Promise<SaveReceipt> => {
  if (!attempt.id) throw new Error('No article save is available to check. Your form has been kept.')
  return (await readReceipt(attempt.id)).data
}

export class BlogSaveUnconfirmedError extends Error {
  constructor(message: string, readonly savedPostId?: string) {
    super(message)
    this.name = 'BlogSaveUnconfirmedError'
  }
}

export const saveArticleInChunks = async (
  payload: Record<string, unknown>,
  mode: 'create' | 'update',
  postId: string | undefined,
  { onUploadProgress, saveAttempt = {} }: BlogWriteOptions,
): Promise<BlogPost> => {
  const { coverImageFile, ...fields } = payload
  const file = coverImageFile instanceof File ? coverImageFile : undefined
  if (file) {
    const error = validateBlogCoverFile(file)
    if (error) throw new Error(error)
  }
  const inputKey = JSON.stringify({ mode, postId, fields })
  const sameInput = saveAttempt.inputKey === inputKey && saveAttempt.file === file
  let completeOnly = false
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new SaveTimeout('Article upload timed out')), 180_000)
  try {
    if (saveAttempt.id && saveAttempt.completionStarted) {
      onUploadProgress?.({ stage: 'checking', percent: 100 })
      const { data } = await readReceipt(saveAttempt.id)
      if (data.state === 'completed' && data.result) {
        if (!sameInput) throw new BlogSaveUnconfirmedError('Your earlier save completed. Open the saved article before applying further edits. Your current form has been kept.', data.result.data._id)
        return data.result.data
      }
      if (data.state === 'processing' && (!data.retryable || !sameInput)) throw new BlogSaveUnconfirmedError('Your earlier save is still processing. Wait briefly, then check its status again. Your form has been kept.')
      completeOnly = sameInput && data.state === 'processing'
      if (data.state === 'open') saveAttempt.completionStarted = false
      // An open session has no committed article; its content can safely be retried.
      if (!sameInput) {
        await request(uploadPath(saveAttempt.id), { method: 'DELETE' }, 5_000)
        Object.keys(saveAttempt).forEach((key) => delete saveAttempt[key as keyof BlogSaveAttempt])
      }
    }

    if (!saveAttempt.id || !sameInput) {
      onUploadProgress?.({ stage: 'preparing', percent: 0 })
      const form = new FormData()
      Object.entries(fields).forEach(([key, value]) => {
        if (value !== undefined) form.set(key, String(value))
      })
      if (file) form.set('coverImage', file)
      // Serialize the whole form so long UTF-8 articles also stay below the
      // hosting request threshold. File contents are not compressed or changed.
      const encoded = new Response(form)
      const body = await encoded.blob()
      if (body.size > MAX_REQUEST_BYTES) throw new Error('The article upload is too large. Keep the cover within 5 MB and the article within 100,000 characters.')
      const started = await request<ApiSuccess<{ id: string; chunkBytes: number }>>('/admin/blog/uploads', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, ...(postId ? { postId } : {}), bytes: body.size, contentType: encoded.headers.get('Content-Type') }),
      }, 20_000, controller.signal)
      if (!started.data?.id || started.data.chunkBytes !== CHUNK_BYTES) throw new Error('The article upload service returned an invalid response. Your form has been kept.')
      Object.assign(saveAttempt, { id: started.data.id, inputKey, file, body, completionStarted: false })
    }

    const id = saveAttempt.id!
    const body = saveAttempt.body!
    const count = Math.ceil(body.size / CHUNK_BYTES)
    let sent = 0
    if (!completeOnly) onUploadProgress?.({ stage: 'uploading', percent: 0 })
    for (let offset = 0; !completeOnly && offset < count; offset += 4) {
      await Promise.all(Array.from({ length: Math.min(4, count - offset) }, async (_, position) => {
        const index = offset + position
        const chunk = body.slice(index * CHUNK_BYTES, Math.min((index + 1) * CHUNK_BYTES, body.size))
        await request(`${uploadPath(id)}/chunks/${index}`, {
          method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: chunk,
        }, 30_000, controller.signal)
        sent += chunk.size
        onUploadProgress?.({ stage: 'uploading', percent: Math.round(sent / body.size * 100) })
      }))
    }
    onUploadProgress?.({ stage: 'saving', percent: 100 })
    saveAttempt.completionStarted = true
    const completed = await request<ApiSuccess<BlogPost>>(`${uploadPath(id)}/complete`, { method: 'POST' }, 90_000, controller.signal)
    return completed.data
  } catch (error) {
    controller.abort()
    if (saveAttempt.id && saveAttempt.completionStarted) {
      if (error instanceof BlogSaveUnconfirmedError) throw error
      // A definite validation/auth response is not an unknown network outcome.
      if (error instanceof ApiError && error.statusCode < 500 && error.code !== 'BLOG_UPLOAD_PROCESSING') throw error
      onUploadProgress?.({ stage: 'checking', percent: 100 })
      try {
        const { data } = await readReceipt(saveAttempt.id)
        if (data.state === 'completed' && data.result) {
          if (saveAttempt.inputKey !== inputKey || saveAttempt.file !== file) {
            throw new BlogSaveUnconfirmedError('Your earlier save completed. Open the saved article before applying further edits. Your current form has been kept.', data.result.data._id)
          }
          return data.result.data
        }
        if (data.state === 'processing') throw new BlogSaveUnconfirmedError('The save could not yet be confirmed. Wait briefly, then check its status again. Your form has been kept.')
      } catch (checkError) {
        if (checkError instanceof BlogSaveUnconfirmedError) throw checkError
        throw new BlogSaveUnconfirmedError('We could not confirm whether the article was saved. Check its status before trying a new save. Your form has been kept.')
      }
    } else if (saveAttempt.id) {
      await request(uploadPath(saveAttempt.id), { method: 'DELETE' }, 5_000).catch(() => {})
      Object.keys(saveAttempt).forEach((key) => delete saveAttempt[key as keyof BlogSaveAttempt])
    }
    if (error instanceof SaveTimeout || (error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name))) {
      throw new Error('The upload timed out. Your form and selected cover have been kept. Please check your connection and try again.')
    }
    throw error
  } finally {
    clearTimeout(timer)
  }
}
