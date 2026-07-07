import { describe, expect, it } from 'vitest'

import type { BoardDetail } from '../../api/types'
import { applyOptimisticCardMove } from './applyOptimisticCardMove'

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

describe('applyOptimisticCardMove', () => {
  it('reorders within the same column', () => {
    const result = applyOptimisticCardMove(board, 101, 10, 0)

    const todoColumn = result.columns.find((column) => column.id === 10)
    expect(todoColumn?.cards.map((card) => card.id)).toEqual([101, 100])
    expect(todoColumn?.cards.map((card) => card.position)).toEqual([0, 1])
  })

  it('moves a card into a different column and reindexes both columns', () => {
    const result = applyOptimisticCardMove(board, 100, 11, 0)

    const todoColumn = result.columns.find((column) => column.id === 10)
    const inProgressColumn = result.columns.find((column) => column.id === 11)

    expect(todoColumn?.cards.map((card) => card.id)).toEqual([101])
    expect(todoColumn?.cards[0].position).toBe(0)
    expect(inProgressColumn?.cards.map((card) => card.id)).toEqual([100])
    expect(inProgressColumn?.cards[0].column_id).toBe(11)
    expect(inProgressColumn?.cards[0].position).toBe(0)
  })

  it('clamps an out-of-range position to the end of the target column', () => {
    const result = applyOptimisticCardMove(board, 100, 11, 999)

    const inProgressColumn = result.columns.find((column) => column.id === 11)
    expect(inProgressColumn?.cards.map((card) => card.id)).toEqual([100])
  })

  it('returns the board unchanged when the card cannot be found', () => {
    const result = applyOptimisticCardMove(board, 999, 11, 0)

    expect(result).toBe(board)
  })

  it('returns the board unchanged when the target column cannot be found', () => {
    const result = applyOptimisticCardMove(board, 100, 999, 0)

    expect(result).toBe(board)
  })
})
