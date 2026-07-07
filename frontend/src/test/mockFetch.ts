import { vi } from 'vitest'

interface MockFetchInit {
  ok?: boolean
  status?: number
  statusText?: string
}

export function mockFetch(body: unknown, init: MockFetchInit = {}) {
  const status = init.status ?? 200
  const response = {
    ok: init.ok ?? status < 400,
    status,
    statusText: init.statusText ?? 'OK',
    json: async () => body,
  } as Response
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
