import { afterEach, describe, expect, it, vi } from 'vitest'

import { createCard, deleteCard, moveCard, updateCard } from './cards'

const sampleCard = {
  id: 1,
  column_id: 2,
  title: 'Task',
  description: null,
  priority: 'medium',
  position: 0,
  created_at: '2024-01-01T00:00:00',
  updated_at: '2024-01-01T00:00:00',
}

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

describe('cards api client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('createCard posts to the column cards endpoint', async () => {
    const fetchMock = mockFetch(sampleCard, 201)

    await createCard(2, { title: 'Task' })

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/columns/2/cards')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body as string)).toEqual({ title: 'Task' })
  })

  it('updateCard sends a PATCH with only the provided fields', async () => {
    const fetchMock = mockFetch(sampleCard)

    await updateCard(1, { title: 'Updated' })

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/cards/1')
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body as string)).toEqual({ title: 'Updated' })
  })

  it('deleteCard sends a DELETE to the card endpoint', async () => {
    const fetchMock = mockFetch(null, 204)

    await deleteCard(1)

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/cards/1')
    expect(options.method).toBe('DELETE')
  })

  it('moveCard posts the target column and position', async () => {
    const fetchMock = mockFetch(sampleCard)

    await moveCard(1, 3, 2)

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/cards/1/move')
    expect(JSON.parse(options.body as string)).toEqual({ column_id: 3, position: 2 })
  })
})
