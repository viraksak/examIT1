import {
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Target,
  XCircle,
} from 'lucide-react'
import { useMemo, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { CopyQuestionButton } from '@/components/shared/CopyQuestionButton'
import { EmptyState } from '@/components/shared/EmptyState'
import { MathText } from '@/components/shared/MathText'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { formatDuration } from '@/lib/utils'

export function ResultsPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const reviewSectionRef = useRef<HTMLDivElement | null>(null)

  const { sessions, questions, getSolutionForReview, startPracticeSession } = useExamStore()
  const session = sessions.find((s) => s.id === sessionId)
  const questionMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions])

  const incorrectQuestionIds = useMemo(() => {
    if (!session) return []
    return session.questionIds.filter((qId) => session.answers[qId]?.isCorrect === false)
  }, [session])

  const topicBreakdown = useMemo(() => {
    if (!session) return []
    const stats = new Map<string, { correct: number; total: number }>()
    for (const qId of session.questionIds) {
      const q = questionMap.get(qId)
      const rec = session.answers[qId]
      if (!q || rec?.isCorrect === null || rec?.isCorrect === undefined) continue
      const topics = q.topics.length > 0 ? q.topics : ['General']
      for (const topic of topics) {
        const prev = stats.get(topic) ?? { correct: 0, total: 0 }
        prev.total += 1
        if (rec.isCorrect) prev.correct += 1
        stats.set(topic, prev)
      }
    }
    return Array.from(stats.entries()).map(([topic, val]) => ({
      topic,
      correct: val.correct,
      total: val.total,
      percent: Math.round((val.correct / val.total) * 100),
    }))
  }, [session, questionMap])

  if (!session) {
    return (
      <EmptyState
        icon={<HelpCircle className="h-7 w-7" />}
        title="Results Not Found"
        description="This practice session could not be found."
        action={<Button onClick={() => navigate('/dashboard')}>Return to Dashboard</Button>}
      />
    )
  }

  const gradedTotal = session.scoreCorrect + session.scoreIncorrect

  const handleRetryIncorrect = () => {
    if (incorrectQuestionIds.length === 0) return
    const nextSession = startPracticeSession({
      examId: session.examId,
      title: `Retry Mistakes — ${session.title}`,
      questionIds: incorrectQuestionIds,
      mode: 'practice',
      questionOrder: 'original',
      answerOrder: 'original',
      timeLimitMinutes: null,
    })
    navigate(`/practice/session/${nextSession.id}`)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Score Hero */}
      <Card padding="lg" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge tone="primary" className="mb-2 capitalize">
              {session.mode} Mode Completed
            </Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">{session.title}</h1>
            <p className="text-sm text-[var(--muted)] mt-1">
              Review your performance, inspect explanations, and retry missed questions.
            </p>
          </div>
          <div className="soft-inset px-6 py-4 text-center shrink-0">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)] block">
              Accuracy
            </span>
            <span className="font-display text-4xl font-extrabold text-[var(--primary-strong)]">
              {gradedTotal > 0 ? `${session.accuracyPercent}%` : '—'}
            </span>
            <span className="text-xs text-[var(--muted)] block mt-0.5">
              {session.scoreCorrect} / {gradedTotal} graded
            </span>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="soft-inset p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--success-strong)] font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5" /> Correct
            </div>
            <p className="font-display text-2xl font-bold mt-1">{session.scoreCorrect}</p>
          </div>
          <div className="soft-inset p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--danger-strong)] font-semibold">
              <XCircle className="h-3.5 w-3.5" /> Incorrect
            </div>
            <p className="font-display text-2xl font-bold mt-1">{session.scoreIncorrect}</p>
          </div>
          <div className="soft-inset p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--muted)] font-semibold">
              <HelpCircle className="h-3.5 w-3.5" /> Unanswered
            </div>
            <p className="font-display text-2xl font-bold mt-1">{session.scoreUnanswered}</p>
          </div>
          <div className="soft-inset p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--primary-strong)] font-semibold">
              <Clock className="h-3.5 w-3.5" /> Time Spent
            </div>
            <p className="font-display text-2xl font-bold mt-1">
              {formatDuration(session.elapsedSeconds)}
            </p>
          </div>
        </div>

        {/* Three Major Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border)]">
          <Button
            variant="soft"
            onClick={() => reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
          >
            <ListChecks className="h-4 w-4" /> Review All Answers
          </Button>
          <Button
            variant="primary"
            disabled={incorrectQuestionIds.length === 0}
            onClick={handleRetryIncorrect}
          >
            <RotateCcw className="h-4 w-4" /> Retry Incorrect Questions ({incorrectQuestionIds.length})
          </Button>
          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            <LayoutDashboard className="h-4 w-4" /> Return to Dashboard
          </Button>
        </div>
      </Card>

      {/* Performance by Topic */}
      {topicBreakdown.length > 0 ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Performance by Topic</CardTitle>
              <CardDescription>Spot strong concepts and areas to revisit.</CardDescription>
            </div>
            <Target className="h-5 w-5 text-[var(--primary-strong)]" />
          </CardHeader>
          <div className="space-y-3">
            {topicBreakdown.map((item) => (
              <div key={item.topic} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>{item.topic}</span>
                  <span className="text-[var(--muted)]">
                    {item.correct}/{item.total} ({item.percent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${item.percent}%`,
                      backgroundColor:
                        item.percent >= 70
                          ? 'var(--success)'
                          : item.percent >= 40
                            ? 'var(--warning)'
                            : 'var(--danger)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* Question-by-Question Review */}
      <div ref={reviewSectionRef} className="space-y-4">
        <h2 className="font-display text-lg font-bold">Detailed Question-by-Question Review</h2>
        {session.questionIds.map((qId, idx) => {
          const q = questionMap.get(qId)
          if (!q) return null
          const rec = session.answers[qId]
          const selected = rec?.selectedOptionIds ?? []
          const solution = getSolutionForReview(qId)
          const correctIds = solution?.correctOptionIds ?? []

          return (
            <Card key={qId} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm text-[var(--primary-strong)]">
                    Q{idx + 1}
                  </span>
                  {rec?.isCorrect === true ? (
                    <Badge tone="success">
                      <CheckCircle2 className="h-3 w-3" /> Correct
                    </Badge>
                  ) : rec?.isCorrect === false ? (
                    <Badge tone="danger">
                      <XCircle className="h-3 w-3" /> Incorrect
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Unverified / Not Graded</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <CopyQuestionButton question={q} displayNumber={idx + 1} />
                  <span className="text-xs text-[var(--muted)] inline-flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" /> Source PDF p.{q.sourcePage}
                  </span>
                </div>
              </div>

              <div className="text-sm sm:text-[15px] font-medium">
                <MathText text={q.text} />
              </div>

              {q.type === 'fill_blank' ? (
                <div className="grid sm:grid-cols-2 gap-2.5 text-sm">
                  <div className="soft-inset p-3">
                    <span className="text-xs font-semibold text-[var(--muted)] block mb-1">
                      Your Answer
                    </span>
                    <span>{rec?.textAnswer?.trim() || '— (Unanswered)'}</span>
                  </div>
                  <div className="p-3 rounded-2xl border bg-[var(--success-soft)] border-[var(--success)]">
                    <span className="text-xs font-semibold text-[var(--success-strong)] block mb-1">
                      Accepted Answer(s)
                    </span>
                    <span>{solution?.acceptedTextAnswers?.join(' / ') || 'Not set'}</span>
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => {
                    const isStudentChoice = selected.includes(opt.id)
                    const isCorrectChoice = correctIds.includes(opt.id)
                    return (
                      <div
                        key={opt.id}
                        className={`flex items-start gap-2.5 p-3 rounded-xl border text-sm ${
                          isCorrectChoice
                            ? 'bg-[var(--success-soft)] border-[var(--success)]'
                            : isStudentChoice && !isCorrectChoice
                              ? 'bg-[var(--danger-soft)] border-[var(--danger)]'
                              : 'bg-[var(--surface-subtle)] border-[var(--border)]'
                        }`}
                      >
                        <span className="h-6 w-6 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-bold flex items-center justify-center shrink-0">
                          {opt.label}
                        </span>
                        <div className="flex-1 min-w-0">
                          <MathText text={opt.text} />
                        </div>
                        {isStudentChoice ? (
                          <Badge tone={isCorrectChoice ? 'success' : 'danger'} size="sm">
                            Your choice
                          </Badge>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              )}

              {solution?.explanation ? (
                <div className="rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] p-3.5 text-xs sm:text-sm space-y-1.5">
                  <span className="font-bold text-xs uppercase tracking-wide text-[var(--accent)] flex items-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5" /> How to Solve
                  </span>
                  <MathText text={solution.explanation} />
                </div>
              ) : null}
            </Card>
          )
        })}
      </div>
    </div>
  )
}
