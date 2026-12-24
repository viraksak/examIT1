import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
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

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { signIn, signUp } = useExamStore()
  const rememberedEmail =
    typeof window !== 'undefined' ? (window.localStorage.getItem('examit1_last_email_v1') ?? '') : ''
  const [tab, setTab] = useState<'signup' | 'signin'>(rememberedEmail ? 'signin' : 'signup')
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authMessage, setAuthMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: rememberedEmail, password: '' },
  })

  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: '', email: '', password: '', university: '' },
  })

  const handleSignIn = async (values: SignInValues) => {
    setAuthError(null)
    setAuthMessage(null)
    setSubmitting(true)
    try {
      const result = await signIn(values.email, values.password)
      if (!result.ok) {
        setAuthError(result.error ?? 'Sign in failed.')
        return
      }
      signInForm.reset()
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignUp = async (values: SignUpValues) => {
    setAuthError(null)
    setAuthMessage(null)
    setSubmitting(true)
    try {
      const university = values.university?.trim() || inferUniversityFromEmail(values.email)
      const result = await signUp(values.email, values.password, values.fullName, university)
      if (!result.ok) {
        setAuthError(result.error ?? 'Account creation failed.')
        return
      }
      if (result.message) {
        setAuthMessage(result.message)
        setTab('signin')
        signInForm.setValue('email', values.email)
      }
      signUpForm.reset()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tab === 'signup' ? 'Create Account to Start Exam' : 'Sign in to examIT1'}
      description="Create a student account or sign in to practice exams, track accuracy, and save your mistakes."
      maxWidthClass="max-w-md"
    >
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] mb-5">
        <button
          type="button"
          onClick={() => {
            setTab('signup')
            setAuthError(null)
          }}
          className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'signup'
              ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          Create Account
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('signin')
            setAuthError(null)
          }}
          className={`py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'signin'
              ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--text)]'
          }`}
        >
          Sign In
        </button>
      </div>

      {authError ? (
        <div className="mb-4 p-3 rounded-xl bg-[var(--danger-soft)] text-[var(--danger-strong)] text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{authError}</span>
        </div>
      ) : null}

      {authMessage ? (
        <div className="mb-4 p-3 rounded-xl bg-[var(--success-soft)] text-[var(--success-strong)] text-xs flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{authMessage}</span>
        </div>
      ) : null}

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

          <Button type="submit" size="lg" className="w-full mt-2" disabled={submitting}>
            {submitting ? 'Signing In…' : 'Sign In'}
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

          <Button type="submit" size="lg" className="w-full mt-2" disabled={submitting}>
            {submitting ? 'Creating Account…' : 'Create Account & Continue'}
          </Button>
        </form>
      )}
    </Modal>
  )
}
