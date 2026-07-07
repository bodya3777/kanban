import type { BoardDetail } from '../../api/types'

export function applyOptimisticCardMove(
  board: BoardDetail,
  cardId: number,
  targetColumnId: number,
  targetPosition: number,
): BoardDetail {
  const sourceColumn = board.columns.find((column) =>
    column.cards.some((card) => card.id === cardId),
  )
  const card = sourceColumn?.cards.find((candidate) => candidate.id === cardId)
  const targetColumn = board.columns.find((column) => column.id === targetColumnId)

  if (!sourceColumn || !card || !targetColumn) {
    return board
  }

  const remainingSource = sourceColumn.cards.filter((candidate) => candidate.id !== cardId)
  const isSameColumn = sourceColumn.id === targetColumn.id
  const targetCardsWithoutMoved = isSameColumn ? remainingSource : targetColumn.cards

  const position = Math.max(0, Math.min(targetPosition, targetCardsWithoutMoved.length))
  const movedCard = { ...card, column_id: targetColumn.id }
  const newTargetCards = [...targetCardsWithoutMoved]
  newTargetCards.splice(position, 0, movedCard)
  const reindexedTargetCards = newTargetCards.map((entry, index) => ({
    ...entry,
    position: index,
  }))
  const reindexedSourceCards = remainingSource.map((entry, index) => ({
    ...entry,
    position: index,
  }))

  return {
    ...board,
    columns: board.columns.map((column) => {
      if (column.id === targetColumn.id) {
        return { ...column, cards: reindexedTargetCards }
      }
      if (column.id === sourceColumn.id) {
        return { ...column, cards: reindexedSourceCards }
      }
      return column
    }),
  }
}
