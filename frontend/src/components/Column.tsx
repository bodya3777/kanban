import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'

import type { Column as ColumnData } from '../api/types'
import { Button } from './Button'
import { Card } from './Card'
import { CardModal, type CardFormValues } from './CardModal'

const COLUMN_LABELS: Record<ColumnData['name'], string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
}

const COLUMN_ACCENT: Record<ColumnData['name'], string> = {
  todo: 'border-t-column-todo',
  in_progress: 'border-t-column-in-progress',
  done: 'border-t-column-done',
}

interface ColumnProps {
  column: ColumnData
  onCreateCard: (columnId: number, values: CardFormValues) => void
  onUpdateCard: (cardId: number, values: CardFormValues) => void
  onDeleteCard: (cardId: number) => void
}

export function Column({ column, onCreateCard, onUpdateCard, onDeleteCard }: ColumnProps) {
  const { setNodeRef } = useDroppable({ id: column.id })
  const [modalMode, setModalMode] = useState<'closed' | 'create' | number>('closed')

  const editingCard =
    typeof modalMode === 'number' ? column.cards.find((card) => card.id === modalMode) : undefined

  function handleSubmit(values: CardFormValues) {
    if (typeof modalMode === 'number') {
      onUpdateCard(modalMode, values)
    } else {
      onCreateCard(column.id, values)
    }
    setModalMode('closed')
  }

  return (
    <div
      ref={setNodeRef}
      className={`flex w-72 flex-shrink-0 flex-col gap-3 rounded-lg border-t-4 bg-background p-3 ${COLUMN_ACCENT[column.name]}`}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-text-primary">{COLUMN_LABELS[column.name]}</h2>
        <span className="text-xs text-text-secondary">{column.cards.length}</span>
      </div>

      <SortableContext
        items={column.cards.map((card) => card.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col gap-2">
          {column.cards.map((card) => (
            <Card
              key={card.id}
              card={card}
              onEdit={() => setModalMode(card.id)}
              onDelete={() => onDeleteCard(card.id)}
            />
          ))}
        </div>
      </SortableContext>

      <Button variant="secondary" onClick={() => setModalMode('create')}>
        + Add card
      </Button>

      <CardModal
        key={typeof modalMode === 'number' ? modalMode : 'new'}
        open={modalMode !== 'closed'}
        onClose={() => setModalMode('closed')}
        onSubmit={handleSubmit}
        initialCard={editingCard}
      />
    </div>
  )
}
