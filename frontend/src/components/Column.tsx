import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'

import { getErrorMessage } from '../api/client'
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
  onCreateCard: (columnId: number, values: CardFormValues) => Promise<void>
  onUpdateCard: (cardId: number, values: CardFormValues) => Promise<void>
  onDeleteCard: (cardId: number) => Promise<void>
}

export function Column({ column, onCreateCard, onUpdateCard, onDeleteCard }: ColumnProps) {
  const { setNodeRef } = useDroppable({ id: column.id })
  const [modalMode, setModalMode] = useState<'closed' | 'create' | number>('closed')
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const editingCard =
    typeof modalMode === 'number' ? column.cards.find((card) => card.id === modalMode) : undefined

  function openCreateModal() {
    setModalError(null)
    setModalMode('create')
  }

  function openEditModal(cardId: number) {
    setModalError(null)
    setModalMode(cardId)
  }

  function closeModal() {
    setModalMode('closed')
    setModalError(null)
  }

  async function handleSubmit(values: CardFormValues) {
    setSubmitting(true)
    setModalError(null)
    try {
      if (typeof modalMode === 'number') {
        await onUpdateCard(modalMode, values)
      } else {
        await onCreateCard(column.id, values)
      }
      setModalMode('closed')
    } catch (error) {
      setModalError(getErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(cardId: number) {
    setDeleteError(null)
    try {
      await onDeleteCard(cardId)
    } catch (error) {
      setDeleteError(getErrorMessage(error))
    }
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

      {deleteError && <p className="text-xs text-danger">{deleteError}</p>}

      <SortableContext
        items={column.cards.map((card) => card.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col gap-2">
          {column.cards.map((card) => (
            <Card
              key={card.id}
              card={card}
              onEdit={() => openEditModal(card.id)}
              onDelete={() => handleDelete(card.id)}
            />
          ))}
        </div>
      </SortableContext>

      <Button variant="secondary" onClick={openCreateModal}>
        + Add card
      </Button>

      <CardModal
        key={typeof modalMode === 'number' ? modalMode : 'new'}
        open={modalMode !== 'closed'}
        onClose={closeModal}
        onSubmit={handleSubmit}
        initialCard={editingCard}
        submitting={submitting}
        error={modalError}
      />
    </div>
  )
}
