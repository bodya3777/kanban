import { DndContext, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'

import type { BoardDetail } from '../api/types'
import type { CardFormValues } from './CardModal'
import { Column } from './Column'
import { resolveCardDrop } from './resolveCardDrop'

interface BoardProps {
  board: BoardDetail
  onCreateCard: (columnId: number, values: CardFormValues) => Promise<void>
  onUpdateCard: (cardId: number, values: CardFormValues) => Promise<void>
  onDeleteCard: (cardId: number) => Promise<void>
  onMoveCard: (cardId: number, columnId: number, position: number) => void
}

export function Board({ board, onCreateCard, onUpdateCard, onDeleteCard, onMoveCard }: BoardProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over) {
      return
    }

    const target = resolveCardDrop(board, active.id, over.id)
    if (!target) {
      return
    }

    onMoveCard(target.cardId, target.columnId, target.position)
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
