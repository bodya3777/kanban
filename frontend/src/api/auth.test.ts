import { afterEach, describe, expect, it, vi } from 'vitest'

import { mockFetch } from '../test/mockFetch'
import { login, register } from './auth'

describe('auth api client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('register posts email and password to /auth/register', async () => {
    const fetchMock = mockFetch(
      { id: 1, email: 'a@example.com', created_at: '2024-01-01' },
      { status: 201 },
    )

    await register('a@example.com', 'supersecret1')

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/auth/register')
    expect(JSON.parse(options.body as string)).toEqual({
      email: 'a@example.com',
      password: 'supersecret1',
    })
  })

  it('rejects with ApiError when registering an already-taken email', async () => {
    mockFetch({ detail: 'email already registered' }, { status: 409 })

    await expect(register('a@example.com', 'supersecret1')).rejects.toMatchObject({
      status: 409,
      message: 'email already registered',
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
    mockFetch({ detail: 'invalid email or password' }, { status: 401 })

    await expect(login('a@example.com', 'wrong')).rejects.toMatchObject({
      status: 401,
      message: 'invalid email or password',
    })
  })
})
