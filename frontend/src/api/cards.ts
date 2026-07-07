import { apiRequest } from './client'
import type { Card, Priority } from './types'

export interface CreateCardInput {
  title: string
  description?: string | null
  priority?: Priority
}

export interface UpdateCardInput {
  title?: string
  description?: string | null
  priority?: Priority
}

export function createCard(columnId: number, input: CreateCardInput): Promise<Card> {
  return apiRequest<Card>(`/columns/${columnId}/cards`, { method: 'POST', body: input })
}

export function updateCard(cardId: number, input: UpdateCardInput): Promise<Card> {
  return apiRequest<Card>(`/cards/${cardId}`, { method: 'PATCH', body: input })
}

export function deleteCard(cardId: number): Promise<void> {
  return apiRequest<void>(`/cards/${cardId}`, { method: 'DELETE' })
}

export function moveCard(cardId: number, columnId: number, position: number): Promise<Card> {
  return apiRequest<Card>(`/cards/${cardId}/move`, {
    method: 'POST',
    body: { column_id: columnId, position },
  })
}
