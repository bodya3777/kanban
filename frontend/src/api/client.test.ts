import { afterEach, describe, expect, it, vi } from 'vitest'

import { mockFetch } from '../test/mockFetch'
import { apiRequest, setUnauthorizedListener } from './client'
import { clearStoredToken, getStoredToken, setStoredToken } from './token'

describe('apiRequest', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    clearStoredToken()
    setUnauthorizedListener(null)
  })

  it('returns parsed JSON on success', async () => {
    mockFetch({ id: 1, name: 'Board' })

    const result = await apiRequest<{ id: number; name: string }>('/boards/1')

    expect(result).toEqual({ id: 1, name: 'Board' })
  })

  it('returns undefined for 204 responses without parsing the body', async () => {
    mockFetch(null, { status: 204 })

    const result = await apiRequest('/boards/1', { method: 'DELETE' })

    expect(result).toBeUndefined()
  })

  it('attaches an Authorization header when a token is stored', async () => {
    setStoredToken('test-token')
    const fetchMock = mockFetch({})

    await apiRequest('/boards')

    const [, options] = fetchMock.mock.calls[0] as [
      string,
      RequestInit & { headers: Record<string, string> },
    ]
    expect(options.headers.Authorization).toBe('Bearer test-token')
  })

  it('omits the Authorization header when no token is stored', async () => {
    const fetchMock = mockFetch({})

    await apiRequest('/boards')

    const [, options] = fetchMock.mock.calls[0] as [
      string,
      RequestInit & { headers: Record<string, string> },
    ]
    expect(options.headers.Authorization).toBeUndefined()
  })

  it('throws an ApiError with the response detail message on failure', async () => {
    mockFetch({ detail: 'board not found' }, { ok: false, status: 404, statusText: 'Not Found' })

    await expect(apiRequest('/boards/999')).rejects.toMatchObject({
      status: 404,
      message: 'board not found',
    })
  })

  it('falls back to statusText when the error body is not JSON', async () => {
    const response = {
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
      json: async () => {
        throw new Error('invalid json')
      },
    } as unknown as Response
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))

    await expect(apiRequest('/boards')).rejects.toMatchObject({
      status: 500,
      message: 'Internal Server Error',
    })
  })

  it('clears the stored token on a 401 response', async () => {
    setStoredToken('expired-token')
    mockFetch({ detail: 'invalid token' }, { ok: false, status: 401 })

    await expect(apiRequest('/boards')).rejects.toMatchObject({ status: 401 })

    expect(getStoredToken()).toBeNull()
  })

  it('notifies the registered unauthorized listener on a 401 response', async () => {
    const listener = vi.fn()
    setUnauthorizedListener(listener)
    mockFetch({ detail: 'invalid token' }, { ok: false, status: 401 })

    await expect(apiRequest('/boards')).rejects.toMatchObject({ status: 401 })

    expect(listener).toHaveBeenCalledOnce()
  })
})
