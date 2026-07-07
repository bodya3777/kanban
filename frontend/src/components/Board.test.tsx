import type { DragEndEvent } from '@dnd-kit/core'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { BoardDetail } from '../api/types'
import { Board } from './Board'

let capturedOnDragEnd: ((event: DragEndEvent) => void) | undefined

vi.mock('@dnd-kit/core', async () => {
  const actual = await vi.importActual<typeof import('@dnd-kit/core')>('@dnd-kit/core')
  return {
    ...actual,
    DndContext: ({
      onDragEnd,
      children,
    }: {
      onDragEnd?: (event: DragEndEvent) => void
      children: ReactNode
    }) => {
      capturedOnDragEnd = onDragEnd
      return <div>{children}</div>
    },
  }
})

const emptyBoard: BoardDetail = {
  id: 1,
  name: 'My Board',
  owner_id: 1,
  created_at: '2024-01-01T00:00:00',
  columns: [
    { id: 10, board_id: 1, name: 'todo', position: 0, cards: [] },
    { id: 11, board_id: 1, name: 'in_progress', position: 1, cards: [] },
    { id: 12, board_id: 1, name: 'done', position: 2, cards: [] },
  ],
}

const boardWithCards: BoardDetail = {
  ...emptyBoard,
  columns: [
    {
      id: 10,
      board_id: 1,
      name: 'todo',
      position: 0,
      cards: [
        {
          id: 100,
          column_id: 10,
          title: 'Task',
          description: null,
          priority: 'medium',
          position: 0,
          created_at: '2024-01-01T00:00:00',
          updated_at: '2024-01-01T00:00:00',
        },
      ],
    },
    { id: 11, board_id: 1, name: 'in_progress', position: 1, cards: [] },
    { id: 12, board_id: 1, name: 'done', position: 2, cards: [] },
  ],
}

function asDragEndEvent(activeId: number, overId: number): DragEndEvent {
  return {
    active: { id: activeId },
    over: { id: overId },
  } as unknown as DragEndEvent
}

describe('Board', () => {
  beforeEach(() => {
    capturedOnDragEnd = undefined
  })

  it('renders all three fixed columns', () => {
    render(
      <Board
        board={emptyBoard}
        onCreateCard={vi.fn(async () => {})}
        onUpdateCard={vi.fn(async () => {})}
        onDeleteCard={vi.fn(async () => {})}
        onMoveCard={vi.fn()}
      />,
    )

    expect(screen.getByText('To Do')).toBeInTheDocument()
    expect(screen.getByText('In Progress')).toBeInTheDocument()
    expect(screen.getByText('Done')).toBeInTheDocument()
  })

  it('calls onMoveCard with the resolved card, column, and position on drag end', () => {
    const onMoveCard = vi.fn()
    render(
      <Board
        board={boardWithCards}
        onCreateCard={vi.fn(async () => {})}
        onUpdateCard={vi.fn(async () => {})}
        onDeleteCard={vi.fn(async () => {})}
        onMoveCard={onMoveCard}
      />,
    )

    capturedOnDragEnd?.(asDragEndEvent(100, 11))

    expect(onMoveCard).toHaveBeenCalledWith(100, 11, 0)
  })

  it('does not call onMoveCard when dropped outside any droppable target', () => {
    const onMoveCard = vi.fn()
    render(
      <Board
        board={boardWithCards}
        onCreateCard={vi.fn(async () => {})}
        onUpdateCard={vi.fn(async () => {})}
        onDeleteCard={vi.fn(async () => {})}
        onMoveCard={onMoveCard}
      />,
    )

    capturedOnDragEnd?.({ active: { id: 100 }, over: null } as unknown as DragEndEvent)

    expect(onMoveCard).not.toHaveBeenCalled()
  })
})
