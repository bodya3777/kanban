import { useState, type FormEvent } from 'react'

import type { Card, Priority } from '../api/types'
import { Button } from './Button'
import { Modal } from './Modal'

export interface CardFormValues {
  title: string
  description: string | null
  priority: Priority
}

interface CardModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (values: CardFormValues) => void
  initialCard?: Card
  submitting?: boolean
  error?: string | null
}

export function CardModal({
  open,
  onClose,
  onSubmit,
  initialCard,
  submitting,
  error,
}: CardModalProps) {
  const [title, setTitle] = useState(initialCard?.title ?? '')
  const [description, setDescription] = useState(initialCard?.description ?? '')
  const [priority, setPriority] = useState<Priority>(initialCard?.priority ?? 'medium')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit({
      title,
      description: description.trim() === '' ? null : description,
      priority,
    })
  }

  return (
    <Modal open={open} onClose={onClose} title={initialCard ? 'Edit card' : 'New card'}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm text-text-secondary">
          Title
          <input
            className="rounded-md border border-border bg-background px-3 py-1.5 text-text-primary"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-text-secondary">
          Description
          <textarea
            className="rounded-md border border-border bg-background px-3 py-1.5 text-text-primary"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-text-secondary">
          Priority
          <select
            className="rounded-md border border-border bg-background px-3 py-1.5 text-text-primary"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {initialCard ? 'Save' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
