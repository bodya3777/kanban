import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '../../components/Button'
import { useAuth } from '../auth/useAuth'
import { useBoards, useCreateBoard } from './hooks'

export function BoardListPage() {
  const { data: boards, isLoading, isError } = useBoards()
  const createBoard = useCreateBoard()
  const { logout } = useAuth()
  const [name, setName] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) {
      return
    }
    createBoard.mutate(name, { onSuccess: () => setName('') })
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-text-primary">Your boards</h1>
        <button className="text-sm text-primary hover:underline" onClick={logout}>
          Log out
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mb-6 flex gap-2">
        <input
          className="flex-1 rounded-md border border-border bg-surface px-3 py-1.5 text-text-primary"
          placeholder="New board name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" disabled={createBoard.isPending}>
          Create board
        </Button>
      </form>

      {isLoading && <p className="text-text-secondary">Loading...</p>}
      {isError && <p className="text-danger">Could not load your boards. Please try again.</p>}

      <ul className="flex flex-col gap-2">
        {boards?.map((board) => (
          <li key={board.id}>
            <Link
              to={`/boards/${board.id}`}
              className="block rounded-md border border-border bg-surface px-4 py-3 text-text-primary hover:border-primary"
            >
              {board.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
