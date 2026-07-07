import { DndContext } from '@dnd-kit/core'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Column as ColumnData } from '../api/types'
import type { CardFormValues } from './CardModal'
import { Column } from './Column'

const sampleColumn: ColumnData = {
  id: 1,
  board_id: 1,
  name: 'todo',
  position: 0,
  cards: [
    {
      id: 1,
      column_id: 1,
      title: 'First card',
      description: null,
      priority: 'medium',
      position: 0,
      created_at: '2024-01-01T00:00:00',
      updated_at: '2024-01-01T00:00:00',
    },
  ],
}

interface RenderOverrides {
  onCreateCard?: (columnId: number, values: CardFormValues) => Promise<void>
  onUpdateCard?: (cardId: number, values: CardFormValues) => Promise<void>
  onDeleteCard?: (cardId: number) => Promise<void>
}

function renderColumn(overrides: RenderOverrides = {}) {
  const props = {
    column: sampleColumn,
    onCreateCard: vi.fn<(columnId: number, values: CardFormValues) => Promise<void>>(() =>
      Promise.resolve(),
    ),
    onUpdateCard: vi.fn<(cardId: number, values: CardFormValues) => Promise<void>>(() =>
      Promise.resolve(),
    ),
    onDeleteCard: vi.fn<(cardId: number) => Promise<void>>(() => Promise.resolve()),
    ...overrides,
  }
  render(
    <DndContext>
      <Column {...props} />
    </DndContext>,
  )
  return props
}

describe('Column', () => {
  it('renders the column label and its cards', () => {
    renderColumn()

    expect(screen.getByText('To Do')).toBeInTheDocument()
    expect(screen.getByText('First card')).toBeInTheDocument()
  })

  it('opens the create card modal and submits a new card', async () => {
    const onCreateCard = vi.fn<(columnId: number, values: CardFormValues) => Promise<void>>(() =>
      Promise.resolve(),
    )
    renderColumn({ onCreateCard })

    await userEvent.click(screen.getByText('+ Add card'))
    await userEvent.type(screen.getByLabelText('Title'), 'New task')
    await userEvent.click(screen.getByText('Create'))

    expect(onCreateCard).toHaveBeenCalledWith(1, {
      title: 'New task',
      description: null,
      priority: 'medium',
    })
  })

  it('closes the modal only after the create mutation resolves', async () => {
    const onCreateCard = vi.fn<(columnId: number, values: CardFormValues) => Promise<void>>(() =>
      Promise.resolve(),
    )
    renderColumn({ onCreateCard })

    await userEvent.click(screen.getByText('+ Add card'))
    await userEvent.type(screen.getByLabelText('Title'), 'New task')
    await userEvent.click(screen.getByText('Create'))

    expect(screen.queryByText('New card')).not.toBeInTheDocument()
  })

  it('keeps the modal open and shows an error when creating a card fails', async () => {
    const onCreateCard = vi.fn<(columnId: number, values: CardFormValues) => Promise<void>>(() =>
      Promise.reject(new Error('network error')),
    )
    renderColumn({ onCreateCard })

    await userEvent.click(screen.getByText('+ Add card'))
    await userEvent.type(screen.getByLabelText('Title'), 'New task')
    await userEvent.click(screen.getByText('Create'))

    expect(await screen.findByText('network error')).toBeInTheDocument()
    expect(screen.getByText('New card')).toBeInTheDocument()
  })

  it('opens the edit modal for an existing card and submits changes', async () => {
    const onUpdateCard = vi.fn<(cardId: number, values: CardFormValues) => Promise<void>>(() =>
      Promise.resolve(),
    )
    renderColumn({ onUpdateCard })

    await userEvent.click(screen.getByText('Edit'))
    const titleInput = screen.getByLabelText('Title')
    await userEvent.clear(titleInput)
    await userEvent.type(titleInput, 'Renamed')
    await userEvent.click(screen.getByText('Save'))

    expect(onUpdateCard).toHaveBeenCalledWith(1, {
      title: 'Renamed',
      description: null,
      priority: 'medium',
    })
  })

  it('calls onDeleteCard when deleting a card', async () => {
    const onDeleteCard = vi.fn<(cardId: number) => Promise<void>>(() => Promise.resolve())
    renderColumn({ onDeleteCard })

    await userEvent.click(screen.getByText('Delete'))

    expect(onDeleteCard).toHaveBeenCalledWith(1)
  })

  it('shows an error message when deleting a card fails', async () => {
    const onDeleteCard = vi.fn<(cardId: number) => Promise<void>>(() =>
      Promise.reject(new Error('delete failed')),
    )
    renderColumn({ onDeleteCard })

    await userEvent.click(screen.getByText('Delete'))

    expect(await screen.findByText('delete failed')).toBeInTheDocument()
  })
})
