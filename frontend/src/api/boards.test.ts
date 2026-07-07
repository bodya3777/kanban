import { afterEach, describe, expect, it, vi } from 'vitest'

import { createBoard, deleteBoard, getBoard, listBoards } from './boards'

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

  it('createBoard posts the board name', async () => {
    const fetchMock = mockFetch(
      { id: 1, name: 'New', owner_id: 1, created_at: '2024-01-01' },
      201,
    )

    await createBoard('New')

    const [, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(options.method).toBe('POST')
    expect(JSON.parse(options.body as string)).toEqual({ name: 'New' })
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

  it('deleteBoard sends a DELETE to the board endpoint', async () => {
    const fetchMock = mockFetch(null, 204)

    await deleteBoard(5)

    const [url, options] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/boards/5')
    expect(options.method).toBe('DELETE')
  })
})
