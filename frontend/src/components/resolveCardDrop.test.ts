import { describe, expect, it } from 'vitest'

import type { BoardDetail } from '../api/types'
import { resolveCardDrop } from './resolveCardDrop'

const board: BoardDetail = {
  id: 1,
  name: 'My Board',
  owner_id: 1,
  created_at: '2024-01-01T00:00:00',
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
          title: 'First',
          description: null,
          priority: 'medium',
          position: 0,
          created_at: '2024-01-01T00:00:00',
          updated_at: '2024-01-01T00:00:00',
        },
        {
          id: 101,
          column_id: 10,
          title: 'Second',
          description: null,
          priority: 'medium',
          position: 1,
          created_at: '2024-01-01T00:00:00',
          updated_at: '2024-01-01T00:00:00',
        },
      ],
    },
    {
      id: 11,
      board_id: 1,
      name: 'in_progress',
      position: 1,
      cards: [],
    },
  ],
}

describe('resolveCardDrop', () => {
  it('reorders within the same column when dropped on another card', () => {
    const result = resolveCardDrop(board, 101, 100)

    expect(result).toEqual({ cardId: 101, columnId: 10, position: 0 })
  })

  it('moves to the end of an empty column when dropped on the column itself', () => {
    const result = resolveCardDrop(board, 100, 11)

    expect(result).toEqual({ cardId: 100, columnId: 11, position: 0 })
  })

  it('moves between columns when dropped on a card in a different column', () => {
    const boardWithTarget: BoardDetail = {
      ...board,
      columns: [
        board.columns[0],
        {
          ...board.columns[1],
          cards: [
            {
              id: 200,
              column_id: 11,
              title: 'Target column card',
              description: null,
              priority: 'low',
              position: 0,
              created_at: '2024-01-01T00:00:00',
              updated_at: '2024-01-01T00:00:00',
            },
          ],
        },
      ],
    }

    const result = resolveCardDrop(boardWithTarget, 100, 200)

    expect(result).toEqual({ cardId: 100, columnId: 11, position: 0 })
  })

  it('returns null when the dragged card cannot be found', () => {
    const result = resolveCardDrop(board, 999, 10)

    expect(result).toBeNull()
  })

  it('returns null when the drop target cannot be found', () => {
    const result = resolveCardDrop(board, 100, 999)

    expect(result).toBeNull()
  })
})
