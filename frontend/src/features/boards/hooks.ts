import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { createBoard, deleteBoard, getBoard, listBoards } from '../../api/boards'

export function useBoards() {
  return useQuery({ queryKey: ['boards'], queryFn: listBoards })
}

export function useBoard(boardId: number) {
  return useQuery({
    queryKey: ['boards', boardId],
    queryFn: () => getBoard(boardId),
    enabled: Number.isInteger(boardId) && boardId > 0,
  })
}

export function useCreateBoard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => createBoard(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] })
    },
  })
}

export function useDeleteBoard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (boardId: number) => deleteBoard(boardId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boards'] })
    },
  })
}
