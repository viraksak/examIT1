import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--primary)] text-white hover:bg-[var(--primary-strong)] shadow-[0_4px_14px_rgba(169,154,232,0.35)] active:scale-[0.985]',
        secondary:
          'bg-[var(--secondary-soft)] text-[var(--text)] border border-[color-mix(in_srgb,var(--secondary)_45%,var(--border))] hover:bg-[color-mix(in_srgb,var(--secondary)_28%,var(--surface))]',
        soft:
          'bg-[var(--primary-soft)] text-[var(--primary-strong)] hover:bg-[color-mix(in_srgb,var(--primary)_24%,transparent)]',
        outline:
          'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--surface-subtle)]',
        ghost:
          'bg-transparent text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)]',
        success:
          'bg-[var(--success)] text-[#1A3F32] hover:brightness-95 font-semibold',
        danger:
          'bg-[var(--danger-soft)] text-[var(--danger-strong)] border border-[color-mix(in_srgb,var(--danger)_50%,transparent)] hover:bg-[color-mix(in_srgb,var(--danger)_28%,transparent)]',
      },
      size: {
        xs: 'h-7 px-2.5 text-xs rounded-lg',
        sm: 'h-9 px-3.5 text-sm rounded-xl',
        md: 'h-10 px-4 text-sm rounded-xl',
        lg: 'h-12 px-6 text-base rounded-2xl',
        icon: 'h-9 w-9 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
