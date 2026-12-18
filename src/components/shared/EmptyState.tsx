import type { ReactNode } from 'react'
import { Card } from '@/components/ui/Card'

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <Card className="text-center py-12 px-6 flex flex-col items-center justify-center max-w-xl mx-auto">
      <div className="h-14 w-14 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-strong)] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-display text-lg font-bold text-[var(--text)]">{title}</h3>
      <p className="text-sm text-[var(--muted)] mt-1.5 max-w-md leading-relaxed">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </Card>
  )
}
