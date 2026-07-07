import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

import type { Card as CardData } from '../api/types'
import { PriorityTag } from './PriorityTag'

interface CardProps {
  card: CardData
  onEdit: () => void
  onDelete: () => void
}

export function Card({ card, onEdit, onDelete }: CardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-col gap-2 rounded-md border border-border bg-surface p-3 shadow-sm"
    >
      <div
        {...attributes}
        {...listeners}
        className="flex cursor-grab items-start justify-between gap-2 active:cursor-grabbing"
      >
        <p className="text-sm font-medium text-text-primary">{card.title}</p>
        <PriorityTag priority={card.priority} />
      </div>
      {card.description && <p className="text-xs text-text-secondary">{card.description}</p>}
      <div className="flex justify-end gap-2 text-xs">
        <button className="text-primary hover:underline" onClick={onEdit}>
          Edit
        </button>
        <button className="text-danger hover:underline" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  )
}
