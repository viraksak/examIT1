import {
  AlertTriangle,
  Bookmark,
  FileText,
  Layers,
  PlayCircle,
  Shuffle,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { formatDuration, formatRelativeDate } from '@/lib/utils'
import type { PracticeMode } from '@/types/exam'

export function PracticeSetupPage() {
  const { exams, questions, bookmarks, mistakes, sessions, startPracticeSession, requireAuth } =
    useExamStore()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const subjectFilter = searchParams.get('subject') ?? 'all'
  const [mode, setMode] = useState<PracticeMode>('practice')

  const visibleExams = useMemo(
    () =>
      subjectFilter === 'all'
        ? exams
        : exams.filter((e) => e.subject === subjectFilter),
    [exams, subjectFilter],
  )

  const inProgressSessions = useMemo(
    () => sessions.filter((s) => s.status === 'in_progress'),
    [sessions],
  )
  const mistakeIds = useMemo(
    () => mistakes.filter((m) => !m.mastered).map((m) => m.questionId),
    [mistakes],
  )
  const bookmarkedIds = useMemo(() => Array.from(bookmarks), [bookmarks])

  const launchNow = (
    title: string,
    questionIds: string[],
    opts?: { examId?: string; random?: boolean },
  ) => {
    if (questionIds.length === 0) return
    requireAuth(() => {
      const session = startPracticeSession({
        examId: opts?.examId,
        title,
        questionIds,
        mode,
        questionOrder: opts?.random ? 'random' : 'original',
        answerOrder: 'original',
        timeLimitMinutes: mode === 'exam' ? 30 : null,
      })
      navigate(`/practice/session/${session.id}`)
    })
  }

  if (questions.length === 0) {
    return (
      <EmptyState
        icon={<PlayCircle className="h-7 w-7" />}
        title="No Questions Available"
        description="Add exam questions in src/data/exams/ to start practicing."
      />
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {subjectFilter === 'all' ? 'Practice' : `${subjectFilter} — Practice`}
            </h1>
            {subjectFilter !== 'all' ? (
              <Button
                size="xs"
                variant="ghost"
                onClick={() => {
                  searchParams.delete('subject')
                  setSearchParams(searchParams, { replace: true })
                }}
              >
                Show All Subjects
              </Button>
            ) : null}
          </div>
          <p className="text-sm text-[var(--muted)] mt-1">
            Choose an exam file below to start practicing immediately.
          </p>
        </div>

        {/* Simple 1-click Mode Toggle */}
        <div
          className="inline-flex p-1 rounded-2xl bg-[var(--surface)] border border-[var(--border)] self-start"
          role="group"
          aria-label="Practice mode"
        >
          <button
            type="button"
            onClick={() => setMode('practice')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'practice'
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Practice Mode
          </button>
          <button
            type="button"
            onClick={() => setMode('exam')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'exam'
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            Exam Mode
          </button>
        </div>
      </div>

      {/* Resume Interrupted Session */}
      {inProgressSessions.length > 0 ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Continue Last Session</CardTitle>
              <CardDescription>Pick up right where you left off.</CardDescription>
            </div>
          </CardHeader>
          <div className="space-y-2.5">
            {inProgressSessions.slice(0, 3).map((sess) => {
              const answeredCount = Object.values(sess.answers).filter(
                (a) => a.selectedOptionIds.length > 0,
              ).length
              return (
                <div
                  key={sess.id}
                  className="soft-inset p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{sess.title}</span>
                      <Badge
                        tone={sess.mode === 'exam' ? 'warning' : 'primary'}
                        className="capitalize"
                      >
                        {sess.mode}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      {answeredCount}/{sess.questionIds.length} answered •{' '}
                      {formatDuration(sess.elapsedSeconds)} • {formatRelativeDate(sess.startedAt)}
                    </p>
                  </div>
                  <Button size="sm" onClick={() => navigate(`/practice/session/${sess.id}`)}>
                    <PlayCircle className="h-4 w-4" /> Resume
                  </Button>
                </div>
              )
            })}
          </div>
        </Card>
      ) : null}

      {/* One-Click Quick Start Cards (only shown on unfiltered /practice view) */}
      {subjectFilter === 'all' ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() =>
              launchNow(
                'All Questions Practice',
                questions.map((q) => q.id),
              )
            }
            className="soft-card soft-card-hover p-4 text-left cursor-pointer"
          >
            <div className="h-9 w-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-strong)] flex items-center justify-center mb-2.5">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <p className="text-sm font-semibold">All Questions</p>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              {questions.length} Qs • Click to start
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              launchNow(
                'Random Mix Practice',
                questions.map((q) => q.id),
                { random: true },
              )
            }
            className="soft-card soft-card-hover p-4 text-left cursor-pointer"
          >
            <div className="h-9 w-9 rounded-xl bg-[var(--secondary-soft)] text-[#3B6B9A] dark:text-[var(--secondary)] flex items-center justify-center mb-2.5">
              <Shuffle className="h-4.5 w-4.5" />
            </div>
            <p className="text-sm font-semibold">Random Mix</p>
            <p className="text-xs text-[var(--muted)] mt-0.5">Shuffled • Click to start</p>
          </button>

          <button
            type="button"
            disabled={bookmarkedIds.length === 0}
            onClick={() => launchNow('Bookmarked Questions', bookmarkedIds)}
            className="soft-card soft-card-hover p-4 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="h-9 w-9 rounded-xl bg-[var(--warning-soft)] text-[var(--warning-strong)] flex items-center justify-center mb-2.5">
              <Bookmark className="h-4.5 w-4.5" />
            </div>
            <p className="text-sm font-semibold">Bookmarked</p>
            <p className="text-xs text-[var(--muted)] mt-0.5">{bookmarkedIds.length} saved</p>
          </button>

          <button
            type="button"
            disabled={mistakeIds.length === 0}
            onClick={() => launchNow('Retry Mistakes', mistakeIds)}
            className="soft-card soft-card-hover p-4 text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="h-9 w-9 rounded-xl bg-[var(--danger-soft)] text-[var(--danger-strong)] flex items-center justify-center mb-2.5">
              <AlertTriangle className="h-4.5 w-4.5" />
            </div>
            <p className="text-sm font-semibold">My Mistakes</p>
            <p className="text-xs text-[var(--muted)] mt-0.5">{mistakeIds.length} pending</p>
          </button>
        </div>
      ) : null}

      {/* Click Any Exam to Start Immediately */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              {subjectFilter === 'all'
                ? 'Choose an Exam File'
                : `${subjectFilter} Exam Files (${visibleExams.length})`}
            </CardTitle>
            <CardDescription>Click any exam file below to begin immediately.</CardDescription>
          </div>
        </CardHeader>
        <div className="space-y-2.5">
          {visibleExams.map((exam) => {
            const examQIds = questions
              .filter((q) => q.examId === exam.id)
              .sort((a, b) => a.questionNumber - b.questionNumber)
              .map((q) => q.id)
            return (
              <div
                key={exam.id}
                onClick={() => launchNow(exam.title, examQIds, { examId: exam.id })}
                className="soft-inset p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[var(--primary)] cursor-pointer transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary-strong)] flex items-center justify-center shrink-0">
                    <FileText className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{exam.title}</p>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      {exam.subject} • {examQIds.length} questions
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={examQIds.length === 0}
                  onClick={(e) => {
                    e.stopPropagation()
                    launchNow(exam.title, examQIds, { examId: exam.id })
                  }}
                >
                  <PlayCircle className="h-4 w-4" /> Start Now
                </Button>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
