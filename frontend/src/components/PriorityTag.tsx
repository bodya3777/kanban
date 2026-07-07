import type { Priority } from '../api/types'

const priorityClasses: Record<Priority, string> = {
  low: 'bg-priority-low/15 text-priority-low',
  medium: 'bg-priority-medium/15 text-priority-medium',
  high: 'bg-priority-high/15 text-priority-high',
}

const priorityLabels: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

interface PriorityTagProps {
  priority: Priority
}

export function PriorityTag({ priority }: PriorityTagProps) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${priorityClasses[priority]}`}>
      {priorityLabels[priority]}
    </span>
  )
}
