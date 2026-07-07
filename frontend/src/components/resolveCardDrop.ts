import type { UniqueIdentifier } from '@dnd-kit/core'

import type { BoardDetail } from '../api/types'

export interface CardDropTarget {
  cardId: number
  columnId: number
  position: number
}

export function resolveCardDrop(
  board: BoardDetail,
  activeId: UniqueIdentifier,
  overId: UniqueIdentifier,
): CardDropTarget | null {
  const cardId = Number(activeId)

  const sourceColumn = board.columns.find((column) =>
    column.cards.some((card) => card.id === cardId),
  )
  if (!sourceColumn) {
    return null
  }

  const columnTarget = board.columns.find((column) => column.id === overId)
  if (columnTarget) {
    return { cardId, columnId: columnTarget.id, position: columnTarget.cards.length }
  }

  const cardTarget = board.columns.find((column) =>
    column.cards.some((card) => card.id === overId),
  )
  if (!cardTarget) {
    return null
  }

  return {
    cardId,
    columnId: cardTarget.id,
    position: cardTarget.cards.findIndex((card) => card.id === overId),
  }
}
