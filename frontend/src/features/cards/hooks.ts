import { useMutation, useQueryClient } from '@tanstack/react-query'

import { createCard, deleteCard, moveCard, updateCard } from '../../api/cards'
import type { CreateCardInput, UpdateCardInput } from '../../api/cards'

export function useCreateCard(boardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ columnId, input }: { columnId: number; input: CreateCardInput }) =>
      createCard(columnId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards', boardId] })
    },
  })
}

export function useUpdateCard(boardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ cardId, input }: { cardId: number; input: UpdateCardInput }) =>
      updateCard(cardId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards', boardId] })
    },
  })
}

export function useDeleteCard(boardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (cardId: number) => deleteCard(cardId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards', boardId] })
    },
  })
}

export function useMoveCard(boardId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      cardId,
      columnId,
      position,
    }: {
      cardId: number
      columnId: number
      position: number
    }) => moveCard(cardId, columnId, position),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards', boardId] })
    },
  })
}
