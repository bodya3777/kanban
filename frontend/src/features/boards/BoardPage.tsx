import { Link, useParams } from 'react-router-dom'

import { Board } from '../../components/Board'
import { useCreateCard, useDeleteCard, useMoveCard, useUpdateCard } from '../cards/hooks'
import { useBoard } from './hooks'

export function BoardPage() {
  const params = useParams<{ boardId: string }>()
  const boardId = Number(params.boardId)
  const isValidBoardId = Number.isInteger(boardId) && boardId > 0

  const { data: board, isLoading, isError } = useBoard(boardId)
  const createCard = useCreateCard(boardId)
  const updateCard = useUpdateCard(boardId)
  const deleteCard = useDeleteCard(boardId)
  const moveCard = useMoveCard(boardId)

  if (!isValidBoardId) {
    return <p className="p-6 text-danger">Invalid board id.</p>
  }

  if (isLoading) {
    return <p className="p-6 text-text-secondary">Loading...</p>
  }

  if (isError || !board) {
    return <p className="p-6 text-text-secondary">Board not found.</p>
  }

  return (
    <div>
      <div className="flex items-center gap-4 border-b border-border p-4">
        <Link to="/" className="text-sm text-primary hover:underline">
          Back to boards
        </Link>
        <h1 className="text-lg font-semibold text-text-primary">{board.name}</h1>
      </div>
      <Board
        board={board}
        onCreateCard={async (columnId, values) => {
          await createCard.mutateAsync({ columnId, input: values })
        }}
        onUpdateCard={async (cardId, values) => {
          await updateCard.mutateAsync({ cardId, input: values })
        }}
        onDeleteCard={async (cardId) => {
          await deleteCard.mutateAsync(cardId)
        }}
        onMoveCard={(cardId, columnId, position) =>
          moveCard.mutate({ cardId, columnId, position })
        }
      />
    </div>
  )
}
