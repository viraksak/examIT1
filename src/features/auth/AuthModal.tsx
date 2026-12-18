import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { Button } from '@/components/ui/Button'
import { FieldLabel, Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'

const signInSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

const signUpSchema = signInSchema.extend({
  fullName: z.string().min(2, 'Please enter your full name'),
  university: z.string().optional(),
})

type SignInValues = z.infer<typeof signInSchema>
type SignUpValues = z.infer<typeof signUpSchema>

function inferUniversityFromEmail(email: string): string | undefined {
  const lower = email.toLowerCase()
  if (lower.endsWith('.hust.edu.vn') || lower.endsWith('@hust.edu.vn')) {
    return 'Hanoi University of Science and Technology (HUST)'
  }
  return undefined
}

function inferNameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? 'Student'
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { signIn } = useExamStore()
  const [tab, setTab] = useState<'signin' | 'signup'>('signin')
  const [showPassword, setShowPassword] = useState(false)

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  })

  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: '', email: '', password: '', university: '' },
  })

  const handleSignIn = (values: SignInValues) => {
    signIn(
      values.email,
      inferNameFromEmail(values.email),
      inferUniversityFromEmail(values.email),
    )
    signInForm.reset()
    onClose()
  }

  const handleSignUp = (values: SignUpValues) => {
    const university = values.university?.trim() || inferUniversityFromEmail(values.email)
    signIn(values.email, values.fullName, university)
    signUpForm.reset()
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tab === 'signin' ? 'Sign in to examIT1' : 'Create Student Account'}
      description="Personalize your local study profile, bookmarks, and mistake notebook."
      maxWidthClass="max-w-md"
    >
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] mb-5">
        <button
          type="button"
          onClick={() => setTab('signin')}
          className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'signin'
              ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => setTab('signup')}
          className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'signup'
              ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          Create Account
        </button>
      </div>

      {tab === 'signin' ? (
        <form onSubmit={signInForm.handleSubmit(handleSignIn)} className="space-y-4">
          <div>
            <FieldLabel htmlFor="signin-email" required>
              Email
            </FieldLabel>
            <div className="relative">
              <Mail className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="signin-email"
                type="email"
                autoComplete="email"
                className="pl-10"
                placeholder="student@sis.hust.edu.vn"
                {...signInForm.register('email')}
              />
            </div>
            {signInForm.formState.errors.email ? (
              <p className="text-xs text-[var(--danger-strong)] mt-1">
                {signInForm.formState.errors.email.message}
              </p>
            ) : null}
          </div>

          <div>
            <FieldLabel htmlFor="signin-password" required>
              Password
            </FieldLabel>
            <div className="relative">
              <Lock className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="pl-10 pr-10"
                placeholder="Minimum 6 characters"
                {...signInForm.register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {signInForm.formState.errors.password ? (
              <p className="text-xs text-[var(--danger-strong)] mt-1">
                {signInForm.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" size="lg" className="w-full mt-2">
            Sign In
          </Button>
        </form>
      ) : (
        <form onSubmit={signUpForm.handleSubmit(handleSignUp)} className="space-y-4">
          <div>
            <FieldLabel htmlFor="signup-name" required>
              Full Name
            </FieldLabel>
            <div className="relative">
              <User className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="signup-name"
                className="pl-10"
                placeholder="e.g., Nguyen Van A"
                {...signUpForm.register('fullName')}
              />
            </div>
            {signUpForm.formState.errors.fullName ? (
              <p className="text-xs text-[var(--danger-strong)] mt-1">
                {signUpForm.formState.errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div>
            <FieldLabel htmlFor="signup-email" required>
              Email
            </FieldLabel>
            <div className="relative">
              <Mail className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                className="pl-10"
                placeholder="student@sis.hust.edu.vn"
                {...signUpForm.register('email')}
              />
            </div>
            {signUpForm.formState.errors.email ? (
              <p className="text-xs text-[var(--danger-strong)] mt-1">
                {signUpForm.formState.errors.email.message}
              </p>
            ) : null}
          </div>

          <div>
            <FieldLabel htmlFor="signup-password" required>
              Password
            </FieldLabel>
            <div className="relative">
              <Lock className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className="pl-10 pr-10"
                placeholder="Minimum 6 characters"
                {...signUpForm.register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {signUpForm.formState.errors.password ? (
              <p className="text-xs text-[var(--danger-strong)] mt-1">
                {signUpForm.formState.errors.password.message}
              </p>
            ) : null}
          </div>

          <div>
            <FieldLabel htmlFor="signup-university">University (optional)</FieldLabel>
            <Input
              id="signup-university"
              placeholder="e.g., Hanoi University of Science and Technology"
              {...signUpForm.register('university')}
            />
          </div>

          <Button type="submit" size="lg" className="w-full mt-2">
            Create Account
          </Button>
        </form>
      )}
    </Modal>
  )
}
