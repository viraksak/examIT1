import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none active:scale-95',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--accent)] text-[var(--accent-fg)] hover:brightness-95',
        secondary:
          'bg-[var(--secondary-soft)] text-[var(--fg)] border border-[var(--border)] hover:border-[var(--accent)]',
        soft:
          'bg-[var(--primary-soft)] text-[var(--primary-strong)] hover:brightness-95',
        outline:
          'bg-[var(--panel)] text-[var(--fg)] border border-[var(--border)] hover:border-[var(--accent)]',
        ghost:
          'bg-transparent text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--primary-soft)]',
        success:
          'bg-[var(--success)] text-[#0C0A14] hover:brightness-95 font-bold',
        danger:
          'bg-[var(--danger-soft)] text-[var(--danger-strong)] border border-[color-mix(in_srgb,var(--danger)_45%,transparent)] hover:brightness-95',
      },
      size: {
        xs: 'h-8 px-3 text-xs',
        sm: 'h-9 px-4 text-xs sm:text-sm',
        md: 'h-10 px-5 text-sm',
        lg: 'h-12 px-6 text-sm sm:text-base',
        icon: 'h-10 w-10',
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
