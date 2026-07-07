export type Priority = 'low' | 'medium' | 'high'

export type ColumnName = 'todo' | 'in_progress' | 'done'

export interface Card {
  id: number
  column_id: number
  title: string
  description: string | null
  priority: Priority
  position: number
  created_at: string
  updated_at: string
}

export interface Column {
  id: number
  board_id: number
  name: ColumnName
  position: number
  cards: Card[]
}

export interface Board {
  id: number
  name: string
  owner_id: number
  created_at: string
}

export interface BoardDetail extends Board {
  columns: Column[]
}
