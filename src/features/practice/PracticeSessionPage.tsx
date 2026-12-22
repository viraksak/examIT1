import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { MathText } from '@/components/shared/MathText'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { formatDuration } from '@/lib/utils'

export function PracticeSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const {
    sessions,
    questions,
    getSolutionForReview,
    updateSessionAnswer,
    toggleSessionFlag,
    updateSessionProgress,
    submitPracticeSession,
  } = useExamStore()

  const session = sessions.find((s) => s.id === sessionId)
  const [currentIndex, setCurrentIndex] = useState(session?.currentIndex ?? 0)
  const [elapsedSeconds, setElapsedSeconds] = useState(session?.elapsedSeconds ?? 0)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(
    session?.remainingSeconds ?? null,
  )
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false)
  const submittedRef = useRef(false)
  const feedbackRef = useRef<HTMLDivElement | null>(null)

  // Redirect if already completed
  useEffect(() => {
    if (session?.status === 'completed') {
      navigate(`/results/${session.id}`, { replace: true })
    }
  }, [session?.status, session?.id, navigate])

  // Countdown / elapsed timer
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1)
      setRemainingSeconds((prev) => {
        if (prev === null) return null
        if (prev <= 1) {
          if (!submittedRef.current) {
            submittedRef.current = true
            submitPracticeSession(session.id)
            navigate(`/results/${session.id}`, { replace: true })
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [session?.id, session?.status, submitPracticeSession, navigate])

  // Persist progress periodically so interrupted sessions can resume cleanly
  useEffect(() => {
    if (!session || session.status !== 'in_progress') return
    updateSessionProgress(session.id, currentIndex, elapsedSeconds, remainingSeconds)
  }, [currentIndex, Math.floor(elapsedSeconds / 5)])

  const questionMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions])
  const validQuestionIds = useMemo(
    () => (session?.questionIds ?? []).filter((id) => questionMap.has(id)),
    [session?.questionIds, questionMap],
  )
  const totalQuestions = validQuestionIds.length
  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, totalQuestions - 1))
  const currentQuestionId = validQuestionIds[safeIndex] ?? ''
  const currentQuestion = currentQuestionId ? questionMap.get(currentQuestionId) : undefined

  const orderedOptions = useMemo(() => {
    if (!currentQuestion || !session) return []
    const order = session.optionOrderMap[currentQuestion.id]
    if (!order) return currentQuestion.options
    const optMap = new Map(currentQuestion.options.map((o) => [o.id, o]))
    return order
      .map((id) => optMap.get(id))
      .filter((o): o is NonNullable<typeof o> => Boolean(o))
  }, [currentQuestion, session])

  if (!session) {
    return (
      <EmptyState
        icon={<HelpCircle className="h-7 w-7" />}
        title="Practice Session Not Found"
        description="Start a new practice or exam simulation session from the Practice tab."
        action={<Button onClick={() => navigate('/practice')}>Go to Practice</Button>}
      />
    )
  }

  const currentRecord = session.answers[currentQuestionId]
  const selectedIds = currentRecord?.selectedOptionIds ?? []
  const typedAnswer = currentRecord?.textAnswer ?? ''
  const isFlagged = currentRecord?.isFlagged ?? false
  const isCheckedInPractice = session.mode === 'practice' && Boolean(currentRecord?.isChecked)

  // Strictly protect answer keys in Exam Mode: NEVER read solutions during Exam Mode!
  const practiceSolution =
    session.mode === 'practice' && isCheckedInPractice && currentQuestion
      ? getSolutionForReview(currentQuestion.id)
      : undefined

  const answeredCount = validQuestionIds.filter((qId) => {
    const rec = session.answers[qId]
    return (
      (rec?.selectedOptionIds?.length ?? 0) > 0 || (rec?.textAnswer?.trim().length ?? 0) > 0
    )
  }).length
  const progressPercent = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0

  const handleSelectOption = (optId: string) => {
    if (!currentQuestion) return
    if (isCheckedInPractice) return

    let nextSelected: string[]
    if (currentQuestion.type === 'multiple_select') {
      nextSelected = selectedIds.includes(optId)
        ? selectedIds.filter((id) => id !== optId)
        : [...selectedIds, optId]
    } else {
      nextSelected = [optId]
    }
    updateSessionAnswer(session.id, currentQuestion.id, nextSelected, false)
  }

  const handleTextAnswerChange = (val: string) => {
    if (!currentQuestion || isCheckedInPractice) return
    updateSessionAnswer(session.id, currentQuestion.id, [], false, val)
  }

  const handleCheckPracticeAnswer = () => {
    if (!currentQuestion || session.mode !== 'practice') return
    updateSessionAnswer(session.id, currentQuestion.id, selectedIds, true, typedAnswer)
    window.setTimeout(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }, 60)
  }

  const handleRetryPracticeQuestion = () => {
    if (!currentQuestion || session.mode !== 'practice') return
    updateSessionAnswer(session.id, currentQuestion.id, [], false, '')
  }

  const handleFinalSubmit = () => {
    if (submittedRef.current) return
    submittedRef.current = true
    updateSessionProgress(session.id, safeIndex, elapsedSeconds, remainingSeconds)
    submitPracticeSession(session.id)
    setConfirmSubmitOpen(false)
    navigate(`/results/${session.id}`, { replace: true })
  }

  if (!currentQuestion) {
    return null
  }

  return (
    <div className="max-w-5xl mx-auto space-y-3">
      {/* Compact Top Session Bar */}
      <Card padding="none" className="px-3.5 py-2.5 sm:px-4 sm:py-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Badge tone={session.mode === 'exam' ? 'warning' : 'primary'} className="capitalize">
              {session.mode} mode
            </Badge>
            <h1 className="font-display font-bold text-sm truncate">
              {session.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-semibold ${
                remainingSeconds !== null && remainingSeconds <= 60
                  ? 'bg-[var(--danger-soft)] text-[var(--danger-strong)]'
                  : 'bg-[var(--surface-subtle)] text-[var(--text)] border border-[var(--border)]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {remainingSeconds !== null
                ? `${formatDuration(remainingSeconds)} left`
                : formatDuration(elapsedSeconds)}
            </div>
            <Button size="xs" variant="primary" onClick={() => setConfirmSubmitOpen(true)}>
              <Send className="h-3.5 w-3.5" /> Submit
            </Button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
            <span>
              Question <strong>{safeIndex + 1}</strong> of <strong>{totalQuestions}</strong>
            </span>
            <span>
              {answeredCount}/{totalQuestions} answered ({progressPercent}%)
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
            <div
              className="h-full bg-[var(--primary)] transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Main Split: Question Card + Navigator */}
      <div className="grid lg:grid-cols-12 gap-3 sm:gap-4 items-start">
        <Card padding="none" className="lg:col-span-8 p-3.5 sm:p-5 space-y-3 sm:space-y-3.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge tone="primary">Q{safeIndex + 1}</Badge>
              <Badge tone="neutral">
                {currentQuestion.type === 'fill_blank'
                  ? 'Fill in the Blank'
                  : currentQuestion.type === 'multiple_select'
                    ? 'Select all that apply'
                    : currentQuestion.type === 'true_false'
                      ? 'True / False'
                      : 'Single Choice'}
              </Badge>
              <span className="text-[11px] text-[var(--muted)]">
                p.{currentQuestion.sourcePage}
              </span>
            </div>

            <Button
              size="xs"
              variant={isFlagged ? 'danger' : 'ghost'}
              onClick={() => toggleSessionFlag(session.id, currentQuestion.id)}
            >
              <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
              {isFlagged ? 'Flagged' : 'Flag'}
            </Button>
          </div>

          {/* Question Statement */}
          <div className="text-sm sm:text-[15px] font-medium leading-relaxed text-[var(--text)] min-w-0 overflow-hidden">
            <MathText text={currentQuestion.text} />
          </div>

          {/* Fill-in-the-Blank Input OR Answer Options */}
          {currentQuestion.type === 'fill_blank' ? (
            <div className="space-y-2.5">
              <label
                htmlFor="fill-blank-answer"
                className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
              >
                Your Answer
              </label>
              <Input
                id="fill-blank-answer"
                placeholder="Type your answer here…"
                value={typedAnswer}
                disabled={isCheckedInPractice}
                onChange={(e) => handleTextAnswerChange(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    session.mode === 'practice' &&
                    !isCheckedInPractice &&
                    typedAnswer.trim().length > 0
                  ) {
                    handleCheckPracticeAnswer()
                  }
                }}
                className="text-base py-3"
              />
              {isCheckedInPractice && practiceSolution?.acceptedTextAnswers?.length ? (
                <div className="soft-inset p-3 text-sm">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[var(--success-strong)] block mb-1">
                    Accepted Answer{practiceSolution.acceptedTextAnswers.length > 1 ? 's' : ''}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {practiceSolution.acceptedTextAnswers.map((ans) => (
                      <Badge key={ans} tone="success" size="md">
                        <MathText text={ans} />
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-2">
              {orderedOptions.map((opt, idx) => {
                const displayLetter = String.fromCharCode(65 + idx)
                const isSelected = selectedIds.includes(opt.id)
                const isCorrectOption = Boolean(
                  practiceSolution?.correctOptionIds.includes(opt.id),
                )

                let optionStyle =
                  'bg-[var(--surface-subtle)] border-[var(--border)] hover:border-[var(--primary)]'
                if (isCheckedInPractice && practiceSolution) {
                  if (isCorrectOption) {
                    optionStyle = 'bg-[var(--success-soft)] border-[var(--success)]'
                  } else if (isSelected && !isCorrectOption) {
                    optionStyle = 'bg-[var(--danger-soft)] border-[var(--danger)]'
                  }
                } else if (isSelected) {
                  optionStyle =
                    'bg-[var(--primary-soft)] border-[var(--primary)] ring-1 ring-[var(--primary)]'
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt.id)}
                    className={`w-full text-left flex items-start gap-2.5 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-xl border transition-all cursor-pointer min-w-0 ${optionStyle}`}
                  >
                    {/* Circle indicator for single answer, Square indicator for multiple select */}
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 h-4.5 w-4.5 shrink-0 border-2 flex items-center justify-center transition-colors ${
                        currentQuestion.type === 'multiple_select' ? 'rounded-[5px]' : 'rounded-full'
                      } ${
                        isSelected
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--muted)]/55 bg-[var(--surface)]'
                      }`}
                    >
                      {isSelected ? (
                        currentQuestion.type === 'multiple_select' ? (
                          <Check className="h-3 w-3 stroke-[3]" />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-fg)]" />
                        )
                      ) : null}
                    </span>
                    <span className="text-xs font-bold text-[var(--muted)] mt-0.5 shrink-0">
                      {displayLetter}.
                    </span>
                    <div className="flex-1 text-sm min-w-0">
                      <MathText text={opt.text} />
                    </div>
                    {isCheckedInPractice && practiceSolution && isCorrectOption ? (
                      <CheckCircle2 className="h-5 w-5 text-[var(--success-strong)] shrink-0 mt-0.5" />
                    ) : null}
                    {isCheckedInPractice && practiceSolution && isSelected && !isCorrectOption ? (
                      <XCircle className="h-5 w-5 text-[var(--danger-strong)] shrink-0 mt-0.5" />
                    ) : null}
                  </button>
                )
              })}
            </div>
          )}

          {/* Practice Mode Immediate Feedback Panel (never shown in Exam Mode) */}
          {session.mode === 'practice' && isCheckedInPractice ? (
            <div ref={feedbackRef} className="soft-inset p-4 space-y-2.5">
              {currentRecord?.isCorrect === true ? (
                <p className="text-sm font-semibold text-[var(--success-strong)] flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Correct!
                </p>
              ) : currentRecord?.isCorrect === false ? (
                <p className="text-sm font-semibold text-[var(--danger-strong)] flex items-center gap-1.5">
                  <XCircle className="h-4 w-4" /> Not quite right — review the correct answer above.
                </p>
              ) : (
                <p className="text-sm font-semibold text-[var(--muted)]">
                  This question does not have a verified answer key yet, so it cannot be auto-graded.
                </p>
              )}

              {practiceSolution ? (
                <div className="mt-2 rounded-2xl bg-[var(--panel)] border border-[var(--border)] p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--accent)]">
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>How to Solve</span>
                  </div>
                  {practiceSolution.explanation ? (
                    <div className="text-xs sm:text-sm text-[var(--text)] leading-relaxed">
                      <MathText text={practiceSolution.explanation} />
                    </div>
                  ) : (
                    <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                      {practiceSolution.correctOptionIds.length > 0 ? (
                        <>
                          Correct answer:{' '}
                          <strong className="text-[var(--fg)]">
                            {currentQuestion.options
                              .filter((o) => practiceSolution.correctOptionIds.includes(o.id))
                              .map((o) => o.label)
                              .join(', ')}
                          </strong>
                          . Step-by-step explanation has not been added for this exam file yet.
                        </>
                      ) : (
                        'Step-by-step explanation has not been added for this question yet.'
                      )}
                    </p>
                  )}
                </div>
              ) : null}

              <div className="pt-1">
                <Button size="xs" variant="outline" onClick={handleRetryPracticeQuestion}>
                  <RotateCcw className="h-3.5 w-3.5" /> Retry Question
                </Button>
              </div>
            </div>
          ) : null}

          {/* Action Footer */}
          <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="outline"
              disabled={safeIndex <= 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>

            <div className="flex items-center gap-2">
              {session.mode === 'practice' && !isCheckedInPractice ? (
                <Button variant="soft" onClick={handleCheckPracticeAnswer}>
                  Check Answer
                </Button>
              ) : null}

              {safeIndex < totalQuestions - 1 ? (
                <Button onClick={() => setCurrentIndex((i) => Math.min(totalQuestions - 1, i + 1))}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button variant="success" onClick={() => setConfirmSubmitOpen(true)}>
                  Finish & Submit
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Question Navigator */}
        <Card padding="sm" className="lg:col-span-4 space-y-3">
          <h2 className="font-display font-semibold text-sm">Question Navigator</h2>
          <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5 max-h-[340px] overflow-y-auto pr-1">
            {validQuestionIds.map((qId, idx) => {
              const rec = session.answers[qId]
              const isAnswered =
                (rec?.selectedOptionIds?.length ?? 0) > 0 ||
                (rec?.textAnswer?.trim().length ?? 0) > 0
              const flagged = Boolean(rec?.isFlagged)
              const active = idx === safeIndex

              return (
                <button
                  key={qId}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative h-9 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                      : isAnswered
                        ? 'bg-[var(--primary-soft)] text-[var(--primary-strong)] border-transparent'
                        : 'bg-[var(--surface-subtle)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  {idx + 1}
                  {flagged ? (
                    <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[var(--danger-strong)]" />
                  ) : null}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-3 text-[11px] text-[var(--muted)] pt-2 border-t border-[var(--border)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-[var(--primary)]" /> Current
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded bg-[var(--primary-soft)]" /> Answered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--danger-strong)]" /> Flagged
            </span>
          </div>
        </Card>
      </div>

      {/* Confirm Submit Modal */}
      <Modal
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        title="Submit Examination?"
        description="Once submitted, your answers will be graded and any incorrect questions will be added to your Mistake Notebook."
      >
        <div className="space-y-4">
          <div className="soft-inset p-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-xs text-[var(--muted)] block">Answered</span>
              <strong className="text-base">
                {answeredCount} / {totalQuestions}
              </strong>
            </div>
            <div>
              <span className="text-xs text-[var(--muted)] block">Unanswered</span>
              <strong className="text-base">{totalQuestions - answeredCount}</strong>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirmSubmitOpen(false)}>
              Continue Reviewing
            </Button>
            <Button onClick={handleFinalSubmit}>Submit Now</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
