import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { BoardDetail } from '../api/types'
import { Board } from './Board'

const board: BoardDetail = {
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

describe('Board', () => {
  it('renders all three fixed columns', () => {
    render(
      <Board
        board={board}
        onCreateCard={vi.fn()}
        onUpdateCard={vi.fn()}
        onDeleteCard={vi.fn()}
        onMoveCard={vi.fn()}
      />,
    )

    expect(screen.getByText('To Do')).toBeInTheDocument()
    expect(screen.getByText('In Progress')).toBeInTheDocument()
    expect(screen.getByText('Done')).toBeInTheDocument()
  })
})
