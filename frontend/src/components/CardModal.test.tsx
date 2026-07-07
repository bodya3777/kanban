import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { CardModal } from './CardModal'

describe('CardModal', () => {
  it('does not render when closed', () => {
    render(<CardModal open={false} onClose={vi.fn()} onSubmit={vi.fn()} />)

    expect(screen.queryByText('New card')).not.toBeInTheDocument()
  })

  it('submits title, description, and priority', async () => {
    const onSubmit = vi.fn()
    render(<CardModal open onClose={vi.fn()} onSubmit={onSubmit} />)

    await userEvent.type(screen.getByLabelText('Title'), 'New task')
    await userEvent.type(screen.getByLabelText('Description'), 'Some details')
    await userEvent.selectOptions(screen.getByLabelText('Priority'), 'high')
    await userEvent.click(screen.getByText('Create'))

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'New task',
      description: 'Some details',
      priority: 'high',
    })
  })

  it('converts a blank description to null', async () => {
    const onSubmit = vi.fn()
    render(<CardModal open onClose={vi.fn()} onSubmit={onSubmit} />)

    await userEvent.type(screen.getByLabelText('Title'), 'New task')
    await userEvent.click(screen.getByText('Create'))

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'New task',
      description: null,
      priority: 'medium',
    })
  })

  it('pre-fills fields when editing an existing card', () => {
    render(
      <CardModal
        open
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        initialCard={{
          id: 1,
          column_id: 1,
          title: 'Existing',
          description: 'Existing desc',
          priority: 'low',
          position: 0,
          created_at: '2024-01-01T00:00:00',
          updated_at: '2024-01-01T00:00:00',
        }}
      />,
    )

    expect(screen.getByDisplayValue('Existing')).toBeInTheDocument()
    expect(screen.getByText('Save')).toBeInTheDocument()
  })
})
