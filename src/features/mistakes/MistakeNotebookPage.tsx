import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  PlayCircle,
  RotateCcw,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { CopyQuestionButton } from '@/components/shared/CopyQuestionButton'
import { EmptyState } from '@/components/shared/EmptyState'
import { MathText } from '@/components/shared/MathText'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Select, Textarea } from '@/components/ui/Input'
import { formatRelativeDate } from '@/lib/utils'

export function MistakeNotebookPage() {
  const {
    mistakes,
    exams,
    questions,
    bookmarks,
    getSolutionForReview,
    toggleBookmark,
    updateMistakeNote,
    removeMistake,
    startPracticeSession,
    requireAuth,
  } = useExamStore()
  const navigate = useNavigate()

  const [examFilter, setExamFilter] = useState('all')
  const [subjectFilter, setSubjectFilter] = useState('all')
  const [topicFilter, setTopicFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'mastered'>('pending')

  const examMap = useMemo(() => new Map(exams.map((e) => [e.id, e])), [exams])
  const questionMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions])

  const subjects = useMemo(
    () => Array.from(new Set(mistakes.map((m) => m.subject))).sort(),
    [mistakes],
  )
  const topics = useMemo(() => {
    const set = new Set<string>()
    for (const m of mistakes) for (const t of m.topics) set.add(t)
    return Array.from(set).sort()
  }, [mistakes])

  const filteredMistakes = useMemo(
    () =>
      mistakes.filter((m) => {
        if (!questionMap.has(m.questionId)) return false
        if (examFilter !== 'all' && m.examId !== examFilter) return false
        if (subjectFilter !== 'all' && m.subject !== subjectFilter) return false
        if (topicFilter !== 'all' && !m.topics.includes(topicFilter)) return false
        if (statusFilter === 'pending' && m.mastered) return false
        if (statusFilter === 'mastered' && !m.mastered) return false
        return true
      }),
    [mistakes, questionMap, examFilter, subjectFilter, topicFilter, statusFilter],
  )

  const pendingIds = filteredMistakes.filter((m) => !m.mastered).map((m) => m.questionId)

  const handleRetryFiltered = () => {
    const ids = pendingIds.length > 0 ? pendingIds : filteredMistakes.map((m) => m.questionId)
    if (ids.length === 0) return
    requireAuth(() => {
      const session = startPracticeSession({
        title: `Mistake Notebook Retry (${ids.length} Questions)`,
        questionIds: ids,
        mode: 'practice',
        questionOrder: 'original',
        answerOrder: 'original',
        timeLimitMinutes: null,
      })
      navigate(`/practice/session/${session.id}`)
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">My Mistakes</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Questions you answered incorrectly are collected automatically. Retry them until
            mastered.
          </p>
        </div>
        <Button
          disabled={filteredMistakes.length === 0}
          onClick={handleRetryFiltered}
        >
          <RotateCcw className="h-4 w-4" /> Retry Mistakes ({pendingIds.length || filteredMistakes.length})
        </Button>
      </div>

      {/* Filters */}
      <Card padding="sm" className="grid sm:grid-cols-4 gap-3">
        <Select
          aria-label="Filter by mastery status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pending' | 'mastered')}
        >
          <option value="pending">Needs Review ({mistakes.filter((m) => !m.mastered).length})</option>
          <option value="mastered">Mastered ({mistakes.filter((m) => m.mastered).length})</option>
          <option value="all">All Mistakes ({mistakes.length})</option>
        </Select>

        <Select value={examFilter} onChange={(e) => setExamFilter(e.target.value)}>
          <option value="all">All Exams</option>
          {exams.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}
            </option>
          ))}
        </Select>

        <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="all">All Subjects</option>
          {subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </Select>

        <Select value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)}>
          <option value="all">All Topics</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>
      </Card>

      {filteredMistakes.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-7 w-7" />}
          title={mistakes.length === 0 ? 'Your Mistake Notebook is Clean' : 'No Matching Mistakes'}
          description={
            mistakes.length === 0
              ? 'Complete a practice or exam session. Any incorrectly answered questions will appear here with space for personal study notes.'
              : 'Try switching the status filter to see mastered or all recorded mistakes.'
          }
          action={
            <Button onClick={() => navigate('/practice')}>
              <PlayCircle className="h-4 w-4" /> Go to Practice
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredMistakes.map((entry) => {
            const q = questionMap.get(entry.questionId)
            if (!q) return null
            const exam = examMap.get(entry.examId)
            const solution = getSolutionForReview(q.id)
            const isBookmarked = bookmarks.has(q.id)

            return (
              <Card key={entry.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {entry.mastered ? (
                      <Badge tone="success">
                        <CheckCircle2 className="h-3 w-3" /> Mastered
                      </Badge>
                    ) : (
                      <Badge tone="danger">
                        <AlertTriangle className="h-3 w-3" /> Missed {entry.incorrectCount}x
                      </Badge>
                    )}
                    <Badge tone="neutral">{exam?.subject ?? entry.subject}</Badge>
                    {entry.topics.map((t) => (
                      <Badge key={t} tone="secondary">
                        {t}
                      </Badge>
                    ))}
                    <span className="text-xs text-[var(--muted)]">
                      Last attempt {formatRelativeDate(entry.lastAttemptAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <CopyQuestionButton question={q} displayNumber={q.questionNumber} />
                    <button
                      type="button"
                      onClick={() => toggleBookmark(q.id)}
                      aria-label="Toggle bookmark"
                      className={`h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer ${
                        isBookmarked
                          ? 'bg-[var(--warning-soft)] text-[var(--warning-strong)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeMistake(entry.id)}
                      aria-label="Remove from mistake notebook"
                      className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--danger-strong)] hover:bg-[var(--danger-soft)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="text-sm sm:text-[15px] font-medium">
                  <MathText text={q.text} />
                </div>

                {q.type === 'fill_blank' ? (
                  <div className="p-3 rounded-2xl border bg-[var(--success-soft)] border-[var(--success)] text-sm">
                    <span className="text-xs font-semibold text-[var(--success-strong)] block mb-1">
                      Accepted Answer(s)
                    </span>
                    <span>{solution?.acceptedTextAnswers?.join(' / ') || 'Not set'}</span>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => {
                      const isCorrect = Boolean(solution?.correctOptionIds.includes(opt.id))
                      const wasPicked = entry.lastSelectedOptionIds.includes(opt.id)
                      return (
                        <div
                          key={opt.id}
                          className={`flex items-start gap-2.5 p-3 rounded-xl border text-sm ${
                            isCorrect
                              ? 'bg-[var(--success-soft)] border-[var(--success)]'
                              : wasPicked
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
                        </div>
                      )
                    })}
                  </div>
                )}

                {solution?.explanation ? (
                  <div className="soft-inset p-3 text-xs sm:text-sm">
                    <span className="font-semibold text-[var(--success-strong)] block mb-1">
                      Correct Answer Explanation
                    </span>
                    <MathText text={solution.explanation} />
                  </div>
                ) : null}

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--muted)] mb-1">
                    Personal Study Note
                  </label>
                  <Textarea
                    rows={2}
                    placeholder="Write why you missed this question or a reminder for next time…"
                    value={entry.personalNote}
                    onChange={(e) => updateMistakeNote(entry.id, e.target.value)}
                  />
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
