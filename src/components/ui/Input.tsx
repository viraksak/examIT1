import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const baseFieldClass =
  'w-full h-11 rounded-[20px] border border-[var(--border)] bg-[var(--panel)] px-4 text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/80 transition-colors duration-200 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 disabled:opacity-50'

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(baseFieldClass, className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(baseFieldClass, 'h-auto min-h-[92px] py-3 resize-y', className)}
      {...props}
    />
  )
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(baseFieldClass, 'cursor-pointer', className)} {...props} />
}

export function FieldLabel({
  htmlFor,
  children,
  required,
}: {
  htmlFor?: string
  children: React.ReactNode
  required?: boolean
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)] mb-1.5"
    >
      {children}
      {required ? <span className="text-[var(--danger-strong)] ml-1">*</span> : null}
    </label>
  )
}
