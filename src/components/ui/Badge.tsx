import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap transition-colors',
  {
    variants: {
      tone: {
        neutral: 'bg-[var(--surface-subtle)] text-[var(--muted)] border border-[var(--border)]',
        primary: 'bg-[var(--primary-soft)] text-[var(--primary-strong)]',
        secondary: 'bg-[var(--secondary-soft)] text-[#3B6B9A] dark:text-[var(--secondary)]',
        success: 'bg-[var(--success-soft)] text-[var(--success-strong)]',
        warning: 'bg-[var(--warning-soft)] text-[var(--warning-strong)]',
        danger: 'bg-[var(--danger-soft)] text-[var(--danger-strong)]',
      },
      size: {
        sm: 'px-2.5 py-0.5 text-xs',
        md: 'px-3 py-1 text-xs',
      },
    },
    defaultVariants: {
      tone: 'neutral',
      size: 'sm',
    },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, size, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone, size }), className)} {...props} />
}
