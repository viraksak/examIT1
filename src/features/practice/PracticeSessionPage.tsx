import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Flag,
  HelpCircle,
  Info,
  Lightbulb,
  Printer,
  RotateCcw,
  Send,
  Shuffle,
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
import { formatDuration, shuffleArray } from '@/lib/utils'
import type { Question } from '@/types/exam'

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
  const [copiedQuestionId, setCopiedQuestionId] = useState<string | null>(null)
  const [showAllAnswers, setShowAllAnswers] = useState(false)
  const [shuffledIds, setShuffledIds] = useState<string[] | null>(null)
  const submittedRef = useRef(false)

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
  const orderedQuestionIds = useMemo(() => {
    if (!shuffledIds) return validQuestionIds
    const validSet = new Set(validQuestionIds)
    const kept = shuffledIds.filter((id) => validSet.has(id))
    const missing = validQuestionIds.filter((id) => !kept.includes(id))
    return [...kept, ...missing]
  }, [shuffledIds, validQuestionIds])
  const totalQuestions = orderedQuestionIds.length
  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, totalQuestions - 1))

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

  const answeredCount = validQuestionIds.filter((qId) => {
    const rec = session.answers[qId]
    return (
      (rec?.selectedOptionIds?.length ?? 0) > 0 || (rec?.textAnswer?.trim().length ?? 0) > 0
    )
  }).length
  const progressPercent = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0

  const getOrderedOptions = (q: Question) => {
    const order = session.optionOrderMap[q.id]
    if (!order) return q.options
    const optMap = new Map(q.options.map((o) => [o.id, o]))
    return order
      .map((id) => optMap.get(id))
      .filter((o): o is NonNullable<typeof o> => Boolean(o))
  }

  const handleSelectOption = (q: Question, idx: number, optId: string) => {
    const rec = session.answers[q.id]
    if (session.mode === 'practice' && rec?.isChecked) return
    setCurrentIndex(idx)

    const currentSelected = rec?.selectedOptionIds ?? []
    let nextSelected: string[]
    if (q.type === 'multiple_select') {
      nextSelected = currentSelected.includes(optId)
        ? currentSelected.filter((id) => id !== optId)
        : [...currentSelected, optId]
    } else {
      nextSelected = [optId]
    }
    updateSessionAnswer(session.id, q.id, nextSelected, false)
  }

  const handleTextAnswerChange = (q: Question, idx: number, val: string) => {
    const rec = session.answers[q.id]
    if (session.mode === 'practice' && rec?.isChecked) return
    setCurrentIndex(idx)
    updateSessionAnswer(session.id, q.id, [], false, val)
  }

  const handleCheckPracticeAnswer = (q: Question, idx: number) => {
    if (session.mode !== 'practice') return
    setCurrentIndex(idx)
    const rec = session.answers[q.id]
    updateSessionAnswer(
      session.id,
      q.id,
      rec?.selectedOptionIds ?? [],
      true,
      rec?.textAnswer ?? '',
    )
  }

  const handleRetryPracticeQuestion = (q: Question, idx: number) => {
    if (session.mode !== 'practice') return
    setCurrentIndex(idx)
    updateSessionAnswer(session.id, q.id, [], false, '')
  }

  const handleCopyQuestion = async (q: Question, idx: number, orderedOptions: Question['options']) => {
    const lines = [
      `Question #${idx + 1}: ${q.text}`,
      ...orderedOptions.map((opt, optIdx) => {
        const letter = String.fromCharCode(65 + optIdx)
        return `${letter}. ${opt.text}`
      }),
    ]
    const payload = lines.join('\n')
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload)
      } else {
        const ta = document.createElement('textarea')
        ta.value = payload
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopiedQuestionId(q.id)
      window.setTimeout(() => {
        setCopiedQuestionId((prev) => (prev === q.id ? null : prev))
      }, 1800)
    } catch {
      // Ignore clipboard errors
    }
  }

  const handleShuffleQuestions = () => {
    setShuffledIds(shuffleArray(orderedQuestionIds))
    setCurrentIndex(0)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleExportPdf = async () => {
    const imgs = Array.from(document.querySelectorAll('section[id^="exam-q-"] img')) as HTMLImageElement[]
    await Promise.all(
      imgs.map(
        (img) =>
          new Promise<void>((resolve) => {
            img.loading = 'eager'
            if (img.complete) {
              resolve()
              return
            }
            const done = () => resolve()
            img.addEventListener('load', done, { once: true })
            img.addEventListener('error', done, { once: true })
            window.setTimeout(done, 4000)
          }),
      ),
    )
    window.print()
  }

  const handleJumpToQuestion = (idx: number) => {
    setCurrentIndex(idx)
    const el = document.getElementById(`exam-q-${idx}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleFinalSubmit = () => {
    if (submittedRef.current) return
    submittedRef.current = true
    updateSessionProgress(session.id, safeIndex, elapsedSeconds, remainingSeconds)
    submitPracticeSession(session.id)
    setConfirmSubmitOpen(false)
    navigate(`/results/${session.id}`, { replace: true })
  }

  if (totalQuestions === 0) {
    return (
      <EmptyState
        icon={<HelpCircle className="h-7 w-7" />}
        title="No Questions Available in This Session"
        description="The underlying exam questions may have been removed."
        action={<Button onClick={() => navigate('/practice')}>Back to Practice</Button>}
      />
    )
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Compact Top Bar: Mode, Progress, Timer, Submit */}
      <Card
        padding="none"
        className="print:hidden px-3.5 py-2.5 sm:px-4 sm:py-3 space-y-2 sticky top-15 lg:top-[74px] z-10"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Badge tone={session.mode === 'exam' ? 'warning' : 'primary'}>
              {session.mode === 'exam' ? 'Exam Mode' : 'Practice Mode'}
            </Badge>
            <h1 className="font-display font-bold text-sm sm:text-base truncate">
              {session.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="xs"
              variant="outline"
              onClick={handleShuffleQuestions}
              title="Shuffle question order"
            >
              <Shuffle className="h-3.5 w-3.5" /> Shuffle
            </Button>

            <Button
              size="xs"
              variant="outline"
              onClick={() => void handleExportPdf()}
              title="Export exam and images as PDF"
            >
              <Printer className="h-3.5 w-3.5" /> Export PDF
            </Button>

            {session.mode === 'practice' ? (
              <Button
                size="xs"
                variant={showAllAnswers ? 'soft' : 'outline'}
                onClick={() => setShowAllAnswers((prev) => !prev)}
                aria-pressed={showAllAnswers}
              >
                {showAllAnswers ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Hide Answers
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Show All Answers
                  </>
                )}
              </Button>
            ) : null}

            <div
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold ${
                remainingSeconds !== null && remainingSeconds <= 120
                  ? 'bg-[var(--danger-soft)] border-[var(--danger)] text-[var(--danger-strong)]'
                  : 'bg-[var(--surface-subtle)] border-[var(--border)] text-[var(--text)]'
              }`}
              aria-label="Session timer"
            >
              <Clock className="h-3.5 w-3.5" />
              {remainingSeconds !== null
                ? formatDuration(remainingSeconds)
                : formatDuration(elapsedSeconds)}
            </div>

            <Button size="xs" variant="primary" onClick={() => setConfirmSubmitOpen(true)}>
              <Send className="h-3.5 w-3.5" /> Submit
            </Button>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
            <span>
              <strong>{totalQuestions}</strong> questions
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

      {/* Print-only Exam Header */}
      <div className="hidden print:block pb-3 mb-2 border-b-2 border-[#111111]">
        <h1 className="text-xl font-bold text-[#111111]">{session.title}</h1>
        <p className="text-xs text-[#4b5563] mt-1">
          examIT1 · {totalQuestions} questions
          {showAllAnswers ? ' · Answer Key & Explanations Included' : ''}
        </p>
      </div>

      {/* Main Split: Continuous Vertical Exam Sheet + Question Navigator */}
      <div className="grid lg:grid-cols-12 gap-4 items-start print:block">
        <div className="lg:col-span-8 print:col-span-12 rounded-xl border border-[var(--border)] print:border-0 bg-[var(--panel)] min-w-0 shadow-[var(--shadow-soft)] print:shadow-none">
          {orderedQuestionIds.map((qId, idx) => {
            const q = questionMap.get(qId)
            if (!q) return null

            const rec = session.answers[q.id]
            const selectedIds = rec?.selectedOptionIds ?? []
            const typedAnswer = rec?.textAnswer ?? ''
            const isFlagged = Boolean(rec?.isFlagged)
            const isCheckedInPractice = session.mode === 'practice' && Boolean(rec?.isChecked)
            const isRevealed = session.mode === 'practice' && (isCheckedInPractice || showAllAnswers)

            // Strictly protect answer keys in Exam Mode: NEVER read solutions during Exam Mode!
            const practiceSolution = isRevealed ? getSolutionForReview(q.id) : undefined

            const orderedOptions = getOrderedOptions(q)

            return (
              <section
                key={q.id}
                id={`exam-q-${idx}`}
                className="p-5 sm:p-7 space-y-4 scroll-mt-36"
              >
                {/* Header: clean edX / HUST exam style */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base sm:text-lg font-bold text-[var(--muted)] tracking-tight">
                      Question #{idx + 1}
                    </h2>

                    <div className="print:hidden flex items-center gap-1">
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => void handleCopyQuestion(q, idx, orderedOptions)}
                        aria-label={`Copy question ${idx + 1}`}
                      >
                        {copiedQuestionId === q.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[var(--success-strong)]" />
                            <span className="text-[var(--success-strong)]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </>
                        )}
                      </Button>

                      <Button
                        size="xs"
                        variant={isFlagged ? 'danger' : 'ghost'}
                        onClick={() => toggleSessionFlag(session.id, q.id)}
                      >
                        <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
                        {isFlagged ? 'Flagged' : 'Flag'}
                      </Button>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--muted)]">
                    1 point possible (
                    {q.type === 'fill_blank'
                      ? 'Fill in the blank'
                      : q.type === 'multiple_select'
                        ? 'Select all that apply'
                        : q.type === 'true_false'
                          ? 'True / False'
                          : 'Single choice'}
                    {session.mode === 'exam' ? ', results hidden' : ''} · p.{q.sourcePage})
                  </p>
                </div>

                {/* Question Statement */}
                <div className="text-[15px] leading-relaxed text-[var(--fg)] min-w-0 overflow-hidden">
                  <MathText text={q.text} />
                </div>

                {/* Fill-in-the-Blank Input OR Clean Unboxed Vertical Answer Options */}
                {q.type === 'fill_blank' ? (
                  <div className="space-y-2.5 max-w-lg">
                    <label
                      htmlFor={`fill-blank-${q.id}`}
                      className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)]"
                    >
                      Your Answer
                    </label>
                    <Input
                      id={`fill-blank-${q.id}`}
                      placeholder="Type your answer here…"
                      value={typedAnswer}
                      disabled={isCheckedInPractice}
                      onChange={(e) => handleTextAnswerChange(q, idx, e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          e.key === 'Enter' &&
                          session.mode === 'practice' &&
                          !isCheckedInPractice &&
                          typedAnswer.trim().length > 0
                        ) {
                          handleCheckPracticeAnswer(q, idx)
                        }
                      }}
                      className="rounded-lg text-sm py-2.5"
                    />
                    {isCheckedInPractice && practiceSolution?.acceptedTextAnswers?.length ? (
                      <div className="pt-1 text-sm">
                        <span className="text-xs font-semibold text-[var(--success-strong)] block mb-1">
                          Accepted Answer{practiceSolution.acceptedTextAnswers.length > 1 ? 's' : ''}:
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
                  <div className="space-y-1.5">
                    {orderedOptions.map((opt) => {
                      const isSelected = selectedIds.includes(opt.id)
                      const isCorrectOption = Boolean(
                        practiceSolution?.correctOptionIds.includes(opt.id),
                      )

                      let rowStyle = 'hover:bg-[var(--surface-subtle)]'
                      if (isRevealed && practiceSolution) {
                        if (isCorrectOption) {
                          rowStyle = 'bg-[var(--success-soft)]/70'
                        } else if (isSelected && !isCorrectOption) {
                          rowStyle = 'bg-[var(--danger-soft)]/70'
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectOption(q, idx, opt.id)}
                          className={`w-full text-left flex items-start gap-3 px-2.5 py-2 -mx-2.5 rounded-lg transition-colors cursor-pointer min-w-0 ${rowStyle}`}
                        >
                          {/* Crisp checkbox (square) for multiple-select, radio (circle) for single-choice */}
                          <span
                            aria-hidden="true"
                            className={`mt-[3px] h-[18px] w-[18px] shrink-0 border flex items-center justify-center transition-colors ${
                              q.type === 'multiple_select' ? 'rounded-[4px]' : 'rounded-full'
                            } ${
                              isSelected
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'border-[var(--muted)]/60 bg-[var(--panel)]'
                            }`}
                          >
                            {isSelected ? (
                              q.type === 'multiple_select' ? (
                                <Check className="h-3.5 w-3.5 stroke-[3]" />
                              ) : (
                                <span className="h-2 w-2 rounded-full bg-[var(--accent-fg)]" />
                              )
                            ) : null}
                          </span>

                          <div className="flex-1 text-sm sm:text-[15px] text-[var(--fg)] leading-relaxed min-w-0">
                            <MathText text={opt.text} />
                          </div>

                          {isRevealed && practiceSolution && isCorrectOption ? (
                            <CheckCircle2 className="h-5 w-5 text-[var(--success-strong)] shrink-0 mt-0.5" />
                          ) : null}
                          {isRevealed && practiceSolution && isSelected && !isCorrectOption ? (
                            <XCircle className="h-5 w-5 text-[var(--danger-strong)] shrink-0 mt-0.5" />
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                )}

                {/* Inline Check Answer button (Practice Mode only) */}
                {session.mode === 'practice' && !isRevealed ? (
                  <div className="print:hidden pt-1">
                    <button
                      type="button"
                      onClick={() => handleCheckPracticeAnswer(q, idx)}
                      className="px-5 py-2 rounded-lg border border-[var(--accent)] text-sm font-medium text-[var(--fg)] bg-transparent hover:bg-[var(--primary-soft)] transition-colors cursor-pointer active:scale-95"
                    >
                      Check Answer
                    </button>
                  </div>
                ) : null}

                {/* Clean horizontal accent line under every question (matching reference image) */}
                {isRevealed ? (
                  <div
                    className={`border-t-[3px] border-b border-b-[var(--border)] bg-[var(--surface-subtle)]/60 px-4 py-3.5 space-y-3 ${
                      isCheckedInPractice && rec?.isCorrect === true
                        ? 'border-t-[var(--success)]'
                        : isCheckedInPractice && rec?.isCorrect === false
                          ? 'border-t-[var(--danger)]'
                          : 'border-t-[var(--accent)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {!isCheckedInPractice && showAllAnswers ? (
                        <p className="text-sm font-semibold text-[var(--accent)] flex items-center gap-2">
                          <Eye className="h-4 w-4 shrink-0" /> Answer revealed for review
                        </p>
                      ) : rec?.isCorrect === true ? (
                        <p className="text-sm font-semibold text-[var(--success-strong)] flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0" /> Answer submitted — Correct!
                        </p>
                      ) : rec?.isCorrect === false ? (
                        <p className="text-sm font-semibold text-[var(--danger-strong)] flex items-center gap-2">
                          <XCircle className="h-4 w-4 shrink-0" /> Answer submitted — Not quite right.
                        </p>
                      ) : (
                        <p className="text-sm font-medium text-[var(--fg)] flex items-center gap-2">
                          <Info className="h-4 w-4 shrink-0 text-[var(--accent)]" /> Answer submitted.
                        </p>
                      )}

                      {isCheckedInPractice ? (
                        <button
                          type="button"
                          onClick={() => handleRetryPracticeQuestion(q, idx)}
                          className="print:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer transition-colors"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Retry Question
                        </button>
                      ) : null}
                    </div>

                    {practiceSolution ? (
                      <div className="rounded-lg bg-[var(--panel)] border border-[var(--border)] p-3.5 space-y-1.5">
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
                                  {q.options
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
                  </div>
                ) : (
                  <div className="pt-2">
                    <div className="border-t-[2.5px] border-[var(--accent)]/70 w-full" />
                  </div>
                )}
              </section>
            )
          })}

          {/* Bottom Finish & Submit Footer */}
          <div className="print:hidden p-5 sm:p-7 flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-subtle)]/40 rounded-b-xl">
            <span className="text-xs sm:text-sm text-[var(--muted)]">
              Answered <strong>{answeredCount}</strong> of <strong>{totalQuestions}</strong>{' '}
              questions
            </span>
            <Button variant="success" onClick={() => setConfirmSubmitOpen(true)}>
              <Send className="h-4 w-4" /> Finish & Submit
            </Button>
          </div>
        </div>

        {/* Question Navigator (no inner scroll) */}
        <Card padding="sm" className="print:hidden lg:col-span-4 lg:sticky lg:top-[185px] space-y-3">
          <h2 className="font-display font-semibold text-sm">Question Navigator</h2>
          <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-5 gap-1.5">
            {orderedQuestionIds.map((qId, idx) => {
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
                  onClick={() => handleJumpToQuestion(idx)}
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
