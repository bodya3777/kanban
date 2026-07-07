import { afterEach, describe, expect, it, vi } from 'vitest'

import { mockFetch } from '../test/mockFetch'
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

describe('cards api client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('createCard posts to the column cards endpoint', async () => {
    const fetchMock = mockFetch(sampleCard, { status: 201 })

    await createCard(2, { title: 'Task' })

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/columns/2/cards')
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body as string)).toEqual({ title: 'Task' })
  })

  it('rejects with ApiError when creating a card fails validation', async () => {
    mockFetch({ detail: 'validation error' }, { status: 422 })

    await expect(createCard(2, { title: '' })).rejects.toMatchObject({ status: 422 })
  })

  it('updateCard sends a PATCH with only the provided fields', async () => {
    const fetchMock = mockFetch(sampleCard)

    await updateCard(1, { title: 'Updated' })

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/cards/1')
    expect(options.method).toBe('PATCH')
    expect(JSON.parse(options.body as string)).toEqual({ title: 'Updated' })
  })

  it('rejects with ApiError when the card is not found', async () => {
    mockFetch({ detail: 'card not found' }, { status: 404 })

    await expect(updateCard(999, { title: 'Updated' })).rejects.toMatchObject({
      status: 404,
      message: 'card not found',
    })
  })

  it('deleteCard sends a DELETE to the card endpoint', async () => {
    const fetchMock = mockFetch(null, { status: 204 })

    await deleteCard(1)

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/cards/1')
    expect(options.method).toBe('DELETE')
  })

  it('rejects with ApiError when deleting a card fails', async () => {
    mockFetch({ detail: 'card not found' }, { status: 404 })

    await expect(deleteCard(999)).rejects.toMatchObject({ status: 404 })
  })

  it('moveCard posts the target column and position', async () => {
    const fetchMock = mockFetch(sampleCard)

    await moveCard(1, 3, 2)

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/cards/1/move')
    expect(JSON.parse(options.body as string)).toEqual({ column_id: 3, position: 2 })
  })

  it('rejects with ApiError when the target column is not found', async () => {
    mockFetch({ detail: 'column not found' }, { status: 404 })

    await expect(moveCard(1, 999, 0)).rejects.toMatchObject({
      status: 404,
      message: 'column not found',
    })
  })
})
