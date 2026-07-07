import { afterEach, describe, expect, it, vi } from 'vitest'

import { login, register } from './auth'

function mockFetch(body: unknown, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: status < 400,
    status,
    statusText: 'OK',
    json: async () => body,
  } as Response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('auth api client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('register posts email and password to /auth/register', async () => {
    const fetchMock = mockFetch(
      { id: 1, email: 'a@example.com', created_at: '2024-01-01' },
      201,
    )

    await register('a@example.com', 'supersecret1')

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/auth/register')
    expect(JSON.parse(options.body as string)).toEqual({
      email: 'a@example.com',
      password: 'supersecret1',
    })
  })

  it('login posts credentials and returns the token response', async () => {
    const fetchMock = mockFetch({ access_token: 'abc', token_type: 'bearer' })

    const result = await login('a@example.com', 'supersecret1')

    expect(result).toEqual({ access_token: 'abc', token_type: 'bearer' })
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/auth/login')
  })

  it('rejects with ApiError on invalid credentials', async () => {
    mockFetch({ detail: 'invalid email or password' }, 401)

    await expect(login('a@example.com', 'wrong')).rejects.toMatchObject({
      status: 401,
      message: 'invalid email or password',
    })
  })
})
