import { DndContext } from '@dnd-kit/core'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Card as CardData } from '../api/types'
import { Card } from './Card'

const sampleCard: CardData = {
  id: 1,
  column_id: 1,
  title: 'Write docs',
  description: 'Cover the API',
  priority: 'high',
  position: 0,
  created_at: '2024-01-01T00:00:00',
  updated_at: '2024-01-01T00:00:00',
}

function renderCard(onEdit = vi.fn(), onDelete = vi.fn()) {
  render(
    <DndContext>
      <Card card={sampleCard} onEdit={onEdit} onDelete={onDelete} />
    </DndContext>,
  )
}

describe('Card', () => {
  it('renders title, description, and priority', () => {
    renderCard()

    expect(screen.getByText('Write docs')).toBeInTheDocument()
    expect(screen.getByText('Cover the API')).toBeInTheDocument()
    expect(screen.getByText('High')).toBeInTheDocument()
  })

  it('calls onEdit when Edit is clicked', async () => {
    const onEdit = vi.fn()
    renderCard(onEdit)

    await userEvent.click(screen.getByText('Edit'))

    expect(onEdit).toHaveBeenCalledOnce()
  })

  it('calls onDelete when Delete is clicked', async () => {
    const onDelete = vi.fn()
    renderCard(undefined, onDelete)

    await userEvent.click(screen.getByText('Delete'))

    expect(onDelete).toHaveBeenCalledOnce()
  })
})
