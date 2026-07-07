import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiRequest } from './client'
import { clearStoredToken, setStoredToken } from './token'

function mockFetch(body: unknown, init: Partial<{ ok: boolean; status: number; statusText: string }> = {}) {
  const response = {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    statusText: init.statusText ?? 'OK',
    json: async () => body,
  } as Response
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('apiRequest', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    clearStoredToken()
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

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit & { headers: Record<string, string> }]
    expect(options.headers.Authorization).toBe('Bearer test-token')
  })

  it('omits the Authorization header when no token is stored', async () => {
    const fetchMock = mockFetch({})

    await apiRequest('/boards')

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit & { headers: Record<string, string> }]
    expect(options.headers.Authorization).toBeUndefined()
  })

  it('throws an ApiError with the response detail message on failure', async () => {
    mockFetch(
      { detail: 'board not found' },
      { ok: false, status: 404, statusText: 'Not Found' },
    )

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
})
