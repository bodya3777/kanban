import { useMutation, useQueryClient } from '@tanstack/react-query'

import { createCard, deleteCard, moveCard, updateCard } from '../../api/cards'
import type { CreateCardInput, UpdateCardInput } from '../../api/cards'
import type { BoardDetail } from '../../api/types'
import { applyOptimisticCardMove } from './applyOptimisticCardMove'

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

interface MoveCardArgs {
  cardId: number
  columnId: number
  position: number
}

export function useMoveCard(boardId: number) {
  const queryClient = useQueryClient()
  const queryKey = ['boards', boardId]

  return useMutation({
    mutationFn: ({ cardId, columnId, position }: MoveCardArgs) =>
      moveCard(cardId, columnId, position),
    onMutate: async ({ cardId, columnId, position }: MoveCardArgs) => {
      await queryClient.cancelQueries({ queryKey })
      const previousBoard = queryClient.getQueryData<BoardDetail>(queryKey)
      if (previousBoard) {
        queryClient.setQueryData<BoardDetail>(
          queryKey,
          applyOptimisticCardMove(previousBoard, cardId, columnId, position),
        )
      }
      return { previousBoard }
    },
    onError: (_error, _variables, context) => {
      if (context?.previousBoard) {
        queryClient.setQueryData(queryKey, context.previousBoard)
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey })
    },
  })
}
