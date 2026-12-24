import type { User as SupabaseUser } from '@supabase/supabase-js'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  PROJECT_EXAMS,
  PROJECT_QUESTIONS,
  PROJECT_SOLUTIONS,
  PROJECT_SUBJECTS,
} from '@/data/exams'
import { trackEvent } from '@/lib/analytics'
import { supabase } from '@/lib/supabase'
import { generateId, shuffleArray } from '@/lib/utils'
import type {
  Exam,
  MistakeEntry,
  PracticeConfig,
  PracticeSession,
  Question,
  QuestionSolution,
  StudyDayActivity,
  UserProfile,
} from '@/types/exam'

const STORAGE_KEY = 'examit1_student_progress_v1'
const ACCOUNTS_KEY = 'examit1_accounts_v1'
const LAST_EMAIL_KEY = 'examit1_last_email_v1'
const SIGNED_OUT_KEY = 'examit1_signed_out_v1'

interface StoredAccount {
  email: string
  password: string
  fullName: string
  university?: string
  createdAt: string
}

interface StudentProgressState {
  user: UserProfile | null
  bookmarks: string[]
  sessions: PracticeSession[]
  mistakes: MistakeEntry[]
}

function loadAccounts(): StoredAccount[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : []
  } catch {
    return []
  }
}

function saveAccounts(accounts: StoredAccount[]) {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
  } catch {
    // Ignore storage quota errors
  }
}

function createDefaultProgress(): StudentProgressState {
  return {
    user: null,
    bookmarks: [],
    sessions: [],
    mistakes: [],
  }
}

function loadProgress(): StudentProgressState {
  if (typeof window === 'undefined') return createDefaultProgress()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Partial<StudentProgressState>) : {}
    let user: UserProfile | null = parsed.user ?? null

    // Automatically remember the student's created/signed-in account across reloads
    // unless they explicitly clicked Sign Out.
    const explicitlySignedOut = window.localStorage.getItem(SIGNED_OUT_KEY) === 'true'
    if (!user && !explicitlySignedOut) {
      const accounts = loadAccounts()
      const lastEmail = window.localStorage.getItem(LAST_EMAIL_KEY)
      const remembered =
        (lastEmail ? accounts.find((a) => a.email === lastEmail) : undefined) ??
        accounts[accounts.length - 1]
      if (remembered) {
        const initials = remembered.fullName
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() ?? '')
          .join('')
        user = {
          id: generateId('user'),
          email: remembered.email,
          fullName: remembered.fullName,
          university: remembered.university || 'University Student',
          role: 'student',
          avatarInitials: initials || 'ST',
          createdAt: remembered.createdAt,
        }
      }
    }

    return {
      user,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
    }
  } catch {
    return createDefaultProgress()
  }
}

interface ExamStoreContextValue {
  user: UserProfile | null
  subjects: string[]
  exams: Exam[]
  questions: Question[]
  bookmarks: Set<string>
  sessions: PracticeSession[]
  mistakes: MistakeEntry[]

  // Local student profile & auth gate
  authModalOpen: boolean
  openAuthModal: (onSuccess?: () => void) => void
  closeAuthModal: () => void
  requireAuth: (action: () => void) => void
  signIn: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string; message?: string }>
  signUp: (
    email: string,
    password: string,
    fullName: string,
    university?: string,
  ) => Promise<{ ok: boolean; error?: string; message?: string }>
  signOut: () => void
  updateProfile: (patch: Partial<Pick<UserProfile, 'fullName' | 'university' | 'email'>>) => void
  resetProgress: () => void

  // Protected solution access (Exam Mode never calls this until submission)
  getSolutionForReview: (questionId: string) => QuestionSolution | undefined

  // Bookmarks
  toggleBookmark: (questionId: string) => void

  // Practice Engine
  startPracticeSession: (config: PracticeConfig) => PracticeSession
  updateSessionAnswer: (
    sessionId: string,
    questionId: string,
    selectedOptionIds: string[],
    checkImmediately?: boolean,
    textAnswer?: string,
  ) => { isCorrect: boolean | null } | null
  toggleSessionFlag: (sessionId: string, questionId: string) => void
  updateSessionProgress: (
    sessionId: string,
    currentIndex: number,
    elapsedSeconds: number,
    remainingSeconds?: number | null,
  ) => void
  submitPracticeSession: (sessionId: string) => PracticeSession | null

  // Mistake Notebook
  updateMistakeNote: (mistakeId: string, note: string) => void
  removeMistake: (mistakeId: string) => void

  // Computed analytics
  weeklyActivity: StudyDayActivity[]
}

const ExamStoreContext = createContext<ExamStoreContextValue | null>(null)

function evaluateAnswer(selected: string[], correct: string[]): boolean {
  if (correct.length === 0) return false
  if (selected.length !== correct.length) return false
  const sortedSel = [...selected].sort()
  const sortedCor = [...correct].sort()
  return sortedSel.every((id, idx) => id === sortedCor[idx])
}

function normalizeTextAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function evaluateTextAnswer(input: string, accepted: string[]): boolean {
  const norm = normalizeTextAnswer(input)
  if (!norm || accepted.length === 0) return false
  return accepted.some((ans) => normalizeTextAnswer(ans) === norm)
}

export interface ExamDatasetOverride {
  subjects?: string[]
  exams: Exam[]
  questions: Question[]
  solutions: Record<string, QuestionSolution>
  initialUser?: UserProfile | null
}

function mapSupabaseUser(su: SupabaseUser): UserProfile {
  const email = su.email ?? ''
  const meta = (su.user_metadata ?? {}) as Record<string, unknown>
  const fullName =
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    email.split('@')[0] ||
    'Student'
  const university =
    (typeof meta.university === 'string' && meta.university.trim()) || 'University Student'
  const initials = fullName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')

  return {
    id: su.id,
    email,
    fullName,
    university,
    role: 'student',
    avatarInitials: initials || 'ST',
    createdAt: su.created_at ?? new Date().toISOString(),
  }
}

export function ExamStoreProvider({
  children,
  datasetOverride,
}: {
  children: ReactNode
  datasetOverride?: ExamDatasetOverride
}) {
  const activeExams = datasetOverride?.exams ?? PROJECT_EXAMS
  const activeQuestions = datasetOverride?.questions ?? PROJECT_QUESTIONS
  const activeSolutions = datasetOverride?.solutions ?? PROJECT_SOLUTIONS
  const activeBaseSubjects = datasetOverride?.subjects ?? PROJECT_SUBJECTS

  const [progress, setProgress] = useState<StudentProgressState>(() => {
    const loaded = loadProgress()
    if (datasetOverride?.initialUser !== undefined) {
      return { ...loaded, user: datasetOverride.initialUser }
    }
    return loaded
  })
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [pendingAuthAction, setPendingAuthAction] = useState<(() => void) | null>(null)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
    } catch {
      // Ignore storage quota errors
    }
  }, [progress])

  // Sync cross-device cloud session when Supabase Auth is configured
  useEffect(() => {
    if (!supabase || datasetOverride?.initialUser !== undefined) return

    let active = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      if (data.session?.user) {
        const mapped = mapSupabaseUser(data.session.user)
        setProgress((prev) => ({ ...prev, user: mapped }))
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (session?.user) {
        const mapped = mapSupabaseUser(session.user)
        setProgress((prev) => ({ ...prev, user: mapped }))
      } else if (event === 'SIGNED_OUT') {
        setProgress((prev) => ({ ...prev, user: null }))
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [datasetOverride?.initialUser])

  const bookmarks = useMemo(() => new Set(progress.bookmarks), [progress.bookmarks])

  const subjects = useMemo(() => {
    const set = new Set<string>(activeBaseSubjects)
    for (const exam of activeExams) {
      if (exam.subject.trim()) set.add(exam.subject.trim())
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [activeBaseSubjects, activeExams])

  const openAuthModal = useCallback((onSuccess?: () => void) => {
    setPendingAuthAction(() => onSuccess ?? null)
    setAuthModalOpen(true)
  }, [])

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false)
    setPendingAuthAction(null)
  }, [])

  const requireAuth = useCallback(
    (action: () => void) => {
      if (progress.user) {
        action()
      } else {
        setPendingAuthAction(() => action)
        setAuthModalOpen(true)
      }
    },
    [progress.user],
  )

  const completeAuthSuccess = useCallback(
    (profile: UserProfile) => {
      try {
        window.localStorage.setItem(LAST_EMAIL_KEY, profile.email)
        window.localStorage.removeItem(SIGNED_OUT_KEY)
      } catch {
        // Ignore storage errors
      }
      setProgress((prev) => {
        const nextState = { ...prev, user: profile }
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState))
        } catch {
          // Ignore storage errors
        }
        return nextState
      })
      setAuthModalOpen(false)
      const next = pendingAuthAction
      setPendingAuthAction(null)
      if (next) {
        window.setTimeout(() => next(), 0)
      }
    },
    [pendingAuthAction],
  )

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName: string,
      university?: string,
    ): Promise<{ ok: boolean; error?: string; message?: string }> => {
      const normEmail = email.trim().toLowerCase()
      const trimmedName = fullName.trim() || normEmail.split('@')[0] || 'Student'
      const trimmedUni = university?.trim() || undefined

      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: normEmail,
          password,
          options: {
            data: {
              full_name: trimmedName,
              university: trimmedUni ?? 'University Student',
            },
          },
        })
        if (error) {
          return { ok: false, error: error.message }
        }
        trackEvent('sign_up', { method: 'supabase_email' })
        if (data.session && data.user) {
          completeAuthSuccess(mapSupabaseUser(data.user))
          return { ok: true }
        }
        return {
          ok: true,
          message:
            'Account created! Please check your email to confirm your address, then sign in.',
        }
      }

      const accounts = loadAccounts()
      if (accounts.some((a) => a.email === normEmail)) {
        return { ok: false, error: 'An account with this email already exists. Please Sign In.' }
      }
      const now = new Date().toISOString()
      const nextAccounts: StoredAccount[] = [
        ...accounts,
        {
          email: normEmail,
          password,
          fullName: trimmedName,
          university: trimmedUni,
          createdAt: now,
        },
      ]
      saveAccounts(nextAccounts)

      const initials = trimmedName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')

      trackEvent('sign_up', { method: 'email' })
      completeAuthSuccess({
        id: generateId('user'),
        email: normEmail,
        fullName: trimmedName,
        university: trimmedUni || 'University Student',
        role: 'student',
        avatarInitials: initials || 'ST',
        createdAt: now,
      })
      return { ok: true }
    },
    [completeAuthSuccess],
  )

  const signIn = useCallback(
    async (
      email: string,
      password: string,
    ): Promise<{ ok: boolean; error?: string; message?: string }> => {
      const normEmail = email.trim().toLowerCase()

      if (supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normEmail,
          password,
        })
        if (error) {
          return { ok: false, error: error.message }
        }
        if (data.user) {
          trackEvent('login', { method: 'supabase_email' })
          completeAuthSuccess(mapSupabaseUser(data.user))
          return { ok: true }
        }
        return { ok: false, error: 'Sign in failed. Please try again.' }
      }

      const accounts = loadAccounts()
      const found = accounts.find((a) => a.email === normEmail)
      if (!found) {
        return {
          ok: false,
          error: 'No account found for this email. Please switch to Create Account first.',
        }
      }
      if (found.password !== password) {
        return { ok: false, error: 'Incorrect password. Please try again.' }
      }
      const initials = found.fullName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')

      trackEvent('login', { method: 'email' })
      completeAuthSuccess({
        id: generateId('user'),
        email: found.email,
        fullName: found.fullName,
        university: found.university || 'University Student',
        role: 'student',
        avatarInitials: initials || 'ST',
        createdAt: found.createdAt,
      })
      return { ok: true }
    },
    [completeAuthSuccess],
  )

  const signOut = useCallback(() => {
    if (supabase) {
      void supabase.auth.signOut()
    }
    try {
      window.localStorage.setItem(SIGNED_OUT_KEY, 'true')
    } catch {
      // Ignore storage errors
    }
    setProgress((prev) => {
      const nextState = { ...prev, user: null }
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState))
      } catch {
        // Ignore storage errors
      }
      return nextState
    })
  }, [])

  const updateProfile = useCallback(
    (patch: Partial<Pick<UserProfile, 'fullName' | 'university' | 'email'>>) => {
      if (supabase && (patch.fullName || patch.university)) {
        void supabase.auth.updateUser({
          data: {
            ...(patch.fullName ? { full_name: patch.fullName.trim() } : {}),
            ...(patch.university ? { university: patch.university.trim() } : {}),
          },
        })
      }
      setProgress((prev) => {
        if (!prev.user) return prev
        const nextName = patch.fullName?.trim() || prev.user.fullName
        const initials = nextName
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() ?? '')
          .join('')
        return {
          ...prev,
          user: {
            ...prev.user,
            ...patch,
            fullName: nextName,
            avatarInitials: initials || prev.user.avatarInitials,
          },
        }
      })
    },
    [],
  )

  const resetProgress = useCallback(() => {
    setProgress((prev) => ({
      user: prev.user,
      bookmarks: [],
      sessions: [],
      mistakes: [],
    }))
  }, [])

  const getSolutionForReview = useCallback(
    (questionId: string) => activeSolutions[questionId],
    [activeSolutions],
  )

  const toggleBookmark = useCallback((questionId: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarks.includes(questionId)
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== questionId)
          : [...prev.bookmarks, questionId],
      }
    })
  }, [])

  const startPracticeSession = useCallback(
    (config: PracticeConfig): PracticeSession => {
      const orderedIds =
        config.questionOrder === 'random'
          ? shuffleArray(config.questionIds)
          : [...config.questionIds]

      const optionOrderMap: Record<string, string[]> = {}
      for (const qId of orderedIds) {
        const question = activeQuestions.find((q) => q.id === qId)
        if (!question) continue
        const optIds = question.options.map((o) => o.id)
        optionOrderMap[qId] = config.answerOrder === 'random' ? shuffleArray(optIds) : optIds
      }

      const session: PracticeSession = {
        id: generateId('sess'),
        userId: progress.user?.id ?? 'guest',
        examId: config.examId,
        title: config.title,
        mode: config.mode,
        config,
        questionIds: orderedIds,
        optionOrderMap,
        answers: {},
        currentIndex: 0,
        status: 'in_progress',
        startedAt: new Date().toISOString(),
        elapsedSeconds: 0,
        remainingSeconds:
          config.timeLimitMinutes && config.timeLimitMinutes > 0
            ? config.timeLimitMinutes * 60
            : null,
        scoreCorrect: 0,
        scoreIncorrect: 0,
        scoreUnanswered: orderedIds.length,
        scoreUngraded: 0,
        accuracyPercent: 0,
      }

      setProgress((prev) => ({
        ...prev,
        sessions: [session, ...prev.sessions],
      }))
      trackEvent('exam_started', {
        exam_title: config.title,
        mode: config.mode,
        question_count: orderedIds.length,
      })

      return session
    },
    [progress.user?.id, activeQuestions],
  )

  const updateSessionAnswer = useCallback(
    (
      sessionId: string,
      questionId: string,
      selectedOptionIds: string[],
      checkImmediately = false,
      textAnswer?: string,
    ): { isCorrect: boolean | null } | null => {
      let computedResult: { isCorrect: boolean | null } | null = null

      setProgress((prev) => {
        const session = prev.sessions.find((s) => s.id === sessionId)
        if (!session || session.status === 'completed') return prev

        let isCorrect: boolean | null | undefined = session.answers[questionId]?.isCorrect
        const question = activeQuestions.find((q) => q.id === questionId)

        if (checkImmediately && session.mode === 'practice') {
          const sol = activeSolutions[questionId]
          if (question?.type === 'fill_blank') {
            if (sol?.acceptedTextAnswers && sol.acceptedTextAnswers.length > 0) {
              isCorrect = evaluateTextAnswer(textAnswer ?? '', sol.acceptedTextAnswers)
            } else {
              isCorrect = null
            }
          } else if (sol && sol.correctOptionIds.length > 0) {
            isCorrect = evaluateAnswer(selectedOptionIds, sol.correctOptionIds)
          } else {
            isCorrect = null
          }
          computedResult = { isCorrect }
        }

        const existing = session.answers[questionId]
        const nextAnswers = {
          ...session.answers,
          [questionId]: {
            questionId,
            selectedOptionIds,
            textAnswer: textAnswer !== undefined ? textAnswer : existing?.textAnswer,
            isFlagged: existing?.isFlagged ?? false,
            isChecked: checkImmediately && session.mode === 'practice',
            isCorrect: checkImmediately && session.mode === 'practice' ? isCorrect : undefined,
            timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
          },
        }

        return {
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === sessionId ? { ...s, answers: nextAnswers } : s,
          ),
        }
      })

      return computedResult
    },
    [activeSolutions, activeQuestions],
  )

  const toggleSessionFlag = useCallback((sessionId: string, questionId: string) => {
    setProgress((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) => {
        if (s.id !== sessionId) return s
        const existing = s.answers[questionId]
        return {
          ...s,
          answers: {
            ...s.answers,
            [questionId]: {
              questionId,
              selectedOptionIds: existing?.selectedOptionIds ?? [],
              isFlagged: !(existing?.isFlagged ?? false),
              isChecked: existing?.isChecked,
              isCorrect: existing?.isCorrect,
              timeSpentSeconds: existing?.timeSpentSeconds ?? 0,
            },
          },
        }
      }),
    }))
  }, [])

  const updateSessionProgress = useCallback(
    (
      sessionId: string,
      currentIndex: number,
      elapsedSeconds: number,
      remainingSeconds?: number | null,
    ) => {
      setProgress((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId && s.status === 'in_progress'
            ? {
                ...s,
                currentIndex,
                elapsedSeconds,
                remainingSeconds:
                  remainingSeconds !== undefined ? remainingSeconds : s.remainingSeconds,
              }
            : s,
        ),
      }))
    },
    [],
  )

  const submitPracticeSession = useCallback((sessionId: string): PracticeSession | null => {
    let completedSession: PracticeSession | null = null
    const now = new Date().toISOString()

    setProgress((prev) => {
      const target = prev.sessions.find((s) => s.id === sessionId)
      if (!target) return prev

      let scoreCorrect = 0
      let scoreIncorrect = 0
      let scoreUnanswered = 0
      let scoreUngraded = 0

      const gradedAnswers = { ...target.answers }
      const nextMistakes = [...prev.mistakes]

      for (const qId of target.questionIds) {
        const record = gradedAnswers[qId]
        const selected = record?.selectedOptionIds ?? []
        const typedText = record?.textAnswer ?? ''
        const sol = activeSolutions[qId]
        const question = activeQuestions.find((q) => q.id === qId)
        const exam = question ? activeExams.find((e) => e.id === question.examId) : undefined
        const isFillBlank = question?.type === 'fill_blank'

        const hasResponse = isFillBlank ? typedText.trim().length > 0 : selected.length > 0
        const hasSolution = isFillBlank
          ? Boolean(sol?.acceptedTextAnswers && sol.acceptedTextAnswers.length > 0)
          : Boolean(sol && sol.correctOptionIds.length > 0)

        if (!hasResponse) {
          scoreUnanswered += 1
          gradedAnswers[qId] = {
            questionId: qId,
            selectedOptionIds: [],
            textAnswer: typedText,
            isFlagged: record?.isFlagged ?? false,
            isChecked: true,
            isCorrect: hasSolution ? false : null,
            timeSpentSeconds: record?.timeSpentSeconds ?? 0,
          }
          continue
        }

        if (!hasSolution) {
          scoreUngraded += 1
          gradedAnswers[qId] = {
            questionId: qId,
            selectedOptionIds: selected,
            textAnswer: typedText,
            isFlagged: record?.isFlagged ?? false,
            isChecked: true,
            isCorrect: null,
            timeSpentSeconds: record?.timeSpentSeconds ?? 0,
          }
          continue
        }

        const isCorrect = isFillBlank
          ? evaluateTextAnswer(typedText, sol!.acceptedTextAnswers!)
          : evaluateAnswer(selected, sol!.correctOptionIds)
        gradedAnswers[qId] = {
          questionId: qId,
          selectedOptionIds: selected,
          textAnswer: typedText,
          isFlagged: record?.isFlagged ?? false,
          isChecked: true,
          isCorrect,
          timeSpentSeconds: record?.timeSpentSeconds ?? 0,
        }

        const existingMistakeIdx = nextMistakes.findIndex((m) => m.questionId === qId)

        if (isCorrect) {
          scoreCorrect += 1
          if (existingMistakeIdx >= 0) {
            nextMistakes[existingMistakeIdx] = {
              ...nextMistakes[existingMistakeIdx],
              mastered: true,
              masteredAt: now,
              lastAttemptAt: now,
            }
          }
        } else {
          scoreIncorrect += 1
          if (existingMistakeIdx >= 0) {
            nextMistakes[existingMistakeIdx] = {
              ...nextMistakes[existingMistakeIdx],
              lastSelectedOptionIds: selected,
              incorrectCount: nextMistakes[existingMistakeIdx].incorrectCount + 1,
              mastered: false,
              masteredAt: undefined,
              lastAttemptAt: now,
            }
          } else if (question) {
            nextMistakes.unshift({
              id: generateId('mistake'),
              userId: prev.user?.id ?? 'guest',
              questionId: qId,
              examId: question.examId,
              subject: exam?.subject ?? 'General',
              topics: question.topics,
              lastSelectedOptionIds: selected,
              incorrectCount: 1,
              mastered: false,
              personalNote: '',
              lastAttemptAt: now,
            })
          }
        }
      }

      const gradedTotal = scoreCorrect + scoreIncorrect
      const accuracyPercent =
        gradedTotal > 0 ? Math.round((scoreCorrect / gradedTotal) * 100) : 0

      completedSession = {
        ...target,
        answers: gradedAnswers,
        status: 'completed',
        completedAt: now,
        scoreCorrect,
        scoreIncorrect,
        scoreUnanswered,
        scoreUngraded,
        accuracyPercent,
      }

      return {
        ...prev,
        sessions: prev.sessions.map((s) => (s.id === sessionId ? completedSession! : s)),
        mistakes: nextMistakes,
      }
    })

    return completedSession
  }, [activeSolutions, activeQuestions, activeExams])

  const updateMistakeNote = useCallback((mistakeId: string, note: string) => {
    setProgress((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) =>
        m.id === mistakeId ? { ...m, personalNote: note } : m,
      ),
    }))
  }, [])

  const removeMistake = useCallback((mistakeId: string) => {
    setProgress((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== mistakeId),
    }))
  }, [])

  const weeklyActivity = useMemo<StudyDayActivity[]>(() => {
    const days: StudyDayActivity[] = []
    const now = new Date()
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(now)
      d.setDate(now.getDate() - offset)
      const dateStr = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString(undefined, { weekday: 'short' })
      const matching = progress.sessions.filter(
        (s) => s.status === 'completed' && (s.completedAt ?? s.startedAt).slice(0, 10) === dateStr,
      )
      days.push({
        date: dateStr,
        label,
        sessionsCompleted: matching.length,
        questionsAnswered: matching.reduce(
          (acc, s) => acc + s.scoreCorrect + s.scoreIncorrect + s.scoreUngraded,
          0,
        ),
        minutesStudied: Math.round(matching.reduce((acc, s) => acc + s.elapsedSeconds, 0) / 60),
      })
    }
    return days
  }, [progress.sessions])

  const value = useMemo<ExamStoreContextValue>(
    () => ({
      user: progress.user,
      subjects,
      exams: activeExams,
      questions: activeQuestions,
      bookmarks,
      sessions: progress.sessions,
      mistakes: progress.mistakes,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      requireAuth,
      signIn,
      signUp,
      signOut,
      updateProfile,
      resetProgress,
      getSolutionForReview,
      toggleBookmark,
      startPracticeSession,
      updateSessionAnswer,
      toggleSessionFlag,
      updateSessionProgress,
      submitPracticeSession,
      updateMistakeNote,
      removeMistake,
      weeklyActivity,
    }),
    [
      progress,
      subjects,
      activeExams,
      activeQuestions,
      bookmarks,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      requireAuth,
      signIn,
      signUp,
      signOut,
      updateProfile,
      resetProgress,
      getSolutionForReview,
      toggleBookmark,
      startPracticeSession,
      updateSessionAnswer,
      toggleSessionFlag,
      updateSessionProgress,
      submitPracticeSession,
      updateMistakeNote,
      removeMistake,
      weeklyActivity,
    ],
  )

  return <ExamStoreContext.Provider value={value}>{children}</ExamStoreContext.Provider>
}

export function useExamStore(): ExamStoreContextValue {
  const ctx = useContext(ExamStoreContext)
  if (!ctx) throw new Error('useExamStore must be used within ExamStoreProvider')
  return ctx
}
