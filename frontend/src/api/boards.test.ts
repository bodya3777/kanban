import { afterEach, describe, expect, it, vi } from 'vitest'

import { mockFetch } from '../test/mockFetch'
import { createBoard, deleteBoard, getBoard, listBoards } from './boards'

describe('boards api client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('listBoards issues a GET to /boards', async () => {
    const fetchMock = mockFetch([{ id: 1, name: 'Board', owner_id: 1, created_at: '2024-01-01' }])

    const result = await listBoards()

    expect(result).toHaveLength(1)
    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/boards')
    expect(options.method).toBe('GET')
  })

  it('rejects with ApiError when listing boards fails', async () => {
    mockFetch({ detail: 'invalid token' }, { status: 401 })

    await expect(listBoards()).rejects.toMatchObject({ status: 401, message: 'invalid token' })
  })

  it('createBoard posts the board name', async () => {
    const fetchMock = mockFetch(
      { id: 1, name: 'New', owner_id: 1, created_at: '2024-01-01' },
      { status: 201 },
    )

    await createBoard('New')

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body as string)).toEqual({ name: 'New' })
  })

  it('rejects with ApiError when the board name fails validation', async () => {
    mockFetch({ detail: 'validation error' }, { status: 422 })

    await expect(createBoard('')).rejects.toMatchObject({ status: 422 })
  })

  it('getBoard fetches the given board id', async () => {
    const fetchMock = mockFetch({
      id: 5,
      name: 'Board',
      owner_id: 1,
      created_at: '2024-01-01',
      columns: [],
    })

    await getBoard(5)

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/boards/5')
  })

  it('rejects with ApiError when the board is not found', async () => {
    mockFetch({ detail: 'board not found' }, { status: 404 })

    await expect(getBoard(999)).rejects.toMatchObject({ status: 404, message: 'board not found' })
  })

  it('deleteBoard sends a DELETE to the board endpoint', async () => {
    const fetchMock = mockFetch(null, { status: 204 })

    await deleteBoard(5)

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/boards/5')
    expect(options.method).toBe('DELETE')
  })

  it('rejects with ApiError when deleting a board fails', async () => {
    mockFetch({ detail: 'board not found' }, { status: 404 })

    await expect(deleteBoard(999)).rejects.toMatchObject({ status: 404 })
  })
})
