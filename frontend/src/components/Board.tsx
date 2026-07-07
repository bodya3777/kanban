import { DndContext, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'

import type { BoardDetail } from '../api/types'
import { Column } from './Column'
import type { CardFormValues } from './CardModal'

interface BoardProps {
  board: BoardDetail
  onCreateCard: (columnId: number, values: CardFormValues) => void
  onUpdateCard: (cardId: number, values: CardFormValues) => void
  onDeleteCard: (cardId: number) => void
  onMoveCard: (cardId: number, columnId: number, position: number) => void
}

export function Board({ board, onCreateCard, onUpdateCard, onDeleteCard, onMoveCard }: BoardProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over) {
      return
    }

    const cardId = Number(active.id)
    const overId = over.id

    const sourceColumn = board.columns.find((column) =>
      column.cards.some((card) => card.id === cardId),
    )
    if (!sourceColumn) {
      return
    }

    let targetColumn = board.columns.find((column) => column.id === overId)
    let targetPosition: number

    if (targetColumn) {
      targetPosition = targetColumn.cards.length
    } else {
      targetColumn = board.columns.find((column) =>
        column.cards.some((card) => card.id === overId),
      )
      if (!targetColumn) {
        return
      }
      targetPosition = targetColumn.cards.findIndex((card) => card.id === overId)
    }

    onMoveCard(cardId, targetColumn.id, targetPosition)
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto p-4">
        {board.columns.map((column) => (
          <Column
            key={column.id}
            column={column}
            onCreateCard={onCreateCard}
            onUpdateCard={onUpdateCard}
            onDeleteCard={onDeleteCard}
          />
        ))}
      </div>
    </DndContext>
  )
}
