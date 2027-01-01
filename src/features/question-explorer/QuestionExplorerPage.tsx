import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Filter,
  PlayCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { CopyQuestionButton } from '@/components/shared/CopyQuestionButton'
import { EmptyState } from '@/components/shared/EmptyState'
import { MathText } from '@/components/shared/MathText'
import { VerificationStatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { PdfPreviewPane } from '@/features/document-studio/PdfPreviewPane'
import type { DifficultyLevel, Question, QuestionType } from '@/types/exam'

type ViewMode = 'review' | 'question_only'
type StatusFilter =
  | 'all'
  | 'verified'
  | 'unverified'
  | 'with_answers'
  | 'without_answers'
  | 'bookmarked'

const PAGE_SIZE = 10

function formatQuestionType(type: QuestionType): string {
  if (type === 'fill_blank') return 'Fill in the Blank'
  if (type === 'multiple_select') return 'Multiple Select'
  if (type === 'true_false') return 'True / False'
  return 'Multiple Choice'
}

export function QuestionExplorerPage() {
  const {
    exams,
    questions,
    bookmarks,
    mistakes,
    toggleBookmark,
    getSolutionForReview,
    startPracticeSession,
    requireAuth,
  } = useExamStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const initialExamId = searchParams.get('examId') ?? 'all'
  const subjectParam = searchParams.get('subject') ?? 'all'
  const [examFilter, setExamFilter] = useState<string>(initialExamId)
  const [viewMode, setViewMode] = useState<ViewMode>('review')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [typeFilter, setTypeFilter] = useState<QuestionType | 'all'>('all')
  const [topicFilter, setTopicFilter] = useState<string>('all')
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set())
  const [rangeStart, setRangeStart] = useState('')
  const [rangeEnd, setRangeEnd] = useState('')
  const [page, setPage] = useState(1)

  const [pdfModal, setPdfModal] = useState<{ examId: string; pageNumber: number } | null>(null)

  const examMap = useMemo(() => new Map(exams.map((e) => [e.id, e])), [exams])
  const incorrectQuestionIds = useMemo(
    () => new Set(mistakes.filter((m) => !m.mastered).map((m) => m.questionId)),
    [mistakes],
  )

  const allTopics = useMemo(() => {
    const set = new Set<string>()
    for (const q of questions) {
      if (examFilter !== 'all' && q.examId !== examFilter) continue
      for (const t of q.topics) set.add(t)
    }
    return Array.from(set).sort()
  }, [questions, examFilter])

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase()
    return questions
      .filter((q) => {
        if (examFilter !== 'all' && q.examId !== examFilter) return false
        if (subjectParam !== 'all') {
          const parentExam = examMap.get(q.examId)
          if (parentExam?.subject !== subjectParam) return false
        }
        if (statusFilter === 'verified' && q.verificationStatus !== 'verified') return false
        if (statusFilter === 'unverified' && q.verificationStatus === 'verified') return false
        if (statusFilter === 'with_answers' && !q.hasAnswerKey) return false
        if (statusFilter === 'without_answers' && q.hasAnswerKey) return false
        if (statusFilter === 'bookmarked' && !bookmarks.has(q.id)) return false
        if (typeFilter !== 'all' && q.type !== typeFilter) return false
        if (topicFilter !== 'all' && !q.topics.includes(topicFilter)) return false
        if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false

        if (qLower) {
          const matchesNum =
            String(q.questionNumber) === qLower ||
            `q${q.questionNumber}` === qLower ||
            `#${q.questionNumber}` === qLower
          const matchesText = q.text.toLowerCase().includes(qLower)
          const matchesOptions = q.options.some((o) => o.text.toLowerCase().includes(qLower))
          const matchesTopic = q.topics.some((t) => t.toLowerCase().includes(qLower))
          if (!matchesNum && !matchesText && !matchesOptions && !matchesTopic) return false
        }
        return true
      })
      .sort((a, b) => {
        if (a.examId !== b.examId) return a.examId.localeCompare(b.examId)
        return a.questionNumber - b.questionNumber
      })
  }, [
    questions,
    examFilter,
    subjectParam,
    examMap,
    statusFilter,
    typeFilter,
    topicFilter,
    difficultyFilter,
    searchQuery,
    bookmarks,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedQuestions = useMemo(
    () => filteredQuestions.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredQuestions, safePage],
  )

  const handleExamFilterChange = (nextId: string) => {
    setExamFilter(nextId)
    setPage(1)
    if (nextId === 'all') {
      searchParams.delete('examId')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ examId: nextId }, { replace: true })
    }
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const selectAllFiltered = () => {
    setSelectedIds(new Set(filteredQuestions.map((q) => q.id)))
  }

  const selectRange = () => {
    const start = Number.parseInt(rangeStart, 10)
    const end = Number.parseInt(rangeEnd, 10)
    if (Number.isNaN(start) || Number.isNaN(end)) return
    const low = Math.min(start, end)
    const high = Math.max(start, end)
    const matched = filteredQuestions
      .filter((q) => q.questionNumber >= low && q.questionNumber <= high)
      .map((q) => q.id)
    setSelectedIds(new Set(matched))
  }

  const selectIncorrectOnly = () => {
    const matched = filteredQuestions
      .filter((q) => incorrectQuestionIds.has(q.id))
      .map((q) => q.id)
    setSelectedIds(new Set(matched))
  }

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const launchPracticeWithSelected = () => {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return
    requireAuth(() => {
      const session = startPracticeSession({
        examId: examFilter !== 'all' ? examFilter : undefined,
        title: `Practice (${ids.length} Selected Questions)`,
        questionIds: ids,
        mode: 'practice',
        questionOrder: 'original',
        answerOrder: 'original',
        timeLimitMinutes: null,
      })
      navigate(`/practice/session/${session.id}`)
    })
  }

  const jumpToQuestion = (q: Question, idxInFiltered: number) => {
    const targetPage = Math.floor(idxInFiltered / PAGE_SIZE) + 1
    setPage(targetPage)
    window.setTimeout(() => {
      document.getElementById(`explorer-q-${q.id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }, 60)
  }

  const activePdfExam = pdfModal ? examMap.get(pdfModal.examId) : undefined

  return (
    <div className="space-y-5 pb-20">
      {/* Header & Viewing Mode Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Question Explorer</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Inspect every extracted question, verify answers, browse formulas, and build custom
            practice sets before starting a test.
          </p>
        </div>

        <div
          className="inline-flex p-1 rounded-full bg-[var(--panel)] border border-[var(--border)] self-start"
          role="group"
          aria-label="Answer visibility mode"
        >
          <button
            type="button"
            onClick={() => setViewMode('review')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'review'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" /> Review Mode
          </button>
          <button
            type="button"
            onClick={() => setViewMode('question_only')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              viewMode === 'question_only'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--muted)] hover:text-[var(--fg)]'
            }`}
          >
            <EyeOff className="h-3.5 w-3.5" /> Question-Only Mode
          </button>
        </div>
      </div>

      {/* Filters & Search Card */}
      <Card padding="sm" className="space-y-3">
        <div className="grid sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4 relative">
            <Search className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              className="pl-10"
              placeholder="Search #number, question text, option, topic…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
            />
          </div>

          <div className="sm:col-span-3">
            <Select
              aria-label="Filter by exam"
              value={examFilter}
              onChange={(e) => handleExamFilterChange(e.target.value)}
            >
              <option value="all">All Exams ({questions.length} Qs)</option>
              {exams.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title} ({e.questionCount})
                </option>
              ))}
            </Select>
          </div>

          <div className="sm:col-span-2">
            <Select
              aria-label="Filter by verification or answer status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter)
                setPage(1)
              }}
            >
              <option value="all">All Questions</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
              <option value="with_answers">With Answers</option>
              <option value="without_answers">Without Answers</option>
              <option value="bookmarked">Bookmarked</option>
            </Select>
          </div>

          <div className="sm:col-span-3 grid grid-cols-2 gap-2">
            <Select
              aria-label="Filter by question type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as QuestionType | 'all')
                setPage(1)
              }}
            >
              <option value="all">All Types</option>
              <option value="multiple_choice">Multiple Choice</option>
              <option value="multiple_select">Multiple Select</option>
              <option value="true_false">True / False</option>
              <option value="fill_blank">Fill in the Blank</option>
            </Select>

            <Select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => {
                setDifficultyFilter(e.target.value as DifficultyLevel | 'all')
                setPage(1)
              }}
            >
              <option value="all">Difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </Select>
          </div>
        </div>

        {/* Topic + Selection helpers row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--muted)] inline-flex items-center gap-1">
              <Filter className="h-3.5 w-3.5" /> Select:
            </span>
            <Button size="xs" variant="outline" onClick={selectAllFiltered}>
              All ({filteredQuestions.length})
            </Button>
            {selectedIds.size > 0 ? (
              <Button size="xs" variant="ghost" onClick={() => setSelectedIds(new Set())}>
                Clear ({selectedIds.size})
              </Button>
            ) : null}
            {incorrectQuestionIds.size > 0 ? (
              <Button size="xs" variant="danger" onClick={selectIncorrectOnly}>
                Previous Mistakes
              </Button>
            ) : null}

            {/* Range selector */}
            <div className="inline-flex items-center gap-1 text-xs">
              <Input
                className="h-7 w-14 px-2 py-0 text-xs"
                placeholder="From"
                value={rangeStart}
                onChange={(e) => setRangeStart(e.target.value)}
              />
              <span className="text-[var(--muted)]">–</span>
              <Input
                className="h-7 w-14 px-2 py-0 text-xs"
                placeholder="To"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
              />
              <Button size="xs" variant="soft" onClick={selectRange}>
                Select Range
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {allTopics.length > 0 ? (
              <Select
                className="h-8 py-0 text-xs w-44"
                aria-label="Filter by topic"
                value={topicFilter}
                onChange={(e) => {
                  setTopicFilter(e.target.value)
                  setPage(1)
                }}
              >
                <option value="all">All Topics</option>
                {allTopics.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </Select>
            ) : null}
            <Button
              size="xs"
              variant="ghost"
              onClick={() =>
                setCollapsedIds(
                  collapsedIds.size > 0 ? new Set() : new Set(filteredQuestions.map((q) => q.id)),
                )
              }
            >
              {collapsedIds.size > 0 ? 'Expand All' : 'Collapse All'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Question Number Quick Navigator */}
      {filteredQuestions.length > 0 ? (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-[var(--muted)] mr-1">Jump to:</span>
          {filteredQuestions.slice(0, 30).map((q, idx) => (
            <button
              key={q.id}
              type="button"
              onClick={() => jumpToQuestion(q, idx)}
              className={`h-7 min-w-[32px] px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                selectedIds.has(q.id)
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                  : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--text)]'
              }`}
            >
              {q.questionNumber}
            </button>
          ))}
          {filteredQuestions.length > 30 ? (
            <span className="text-xs text-[var(--muted)]">+{filteredQuestions.length - 30} more</span>
          ) : null}
        </div>
      ) : null}

      {/* Question List */}
      {filteredQuestions.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-7 w-7" />}
          title="No Questions Found"
          description={
            questions.length === 0
              ? 'Upload an exam PDF to extract questions and explore them here.'
              : 'No questions match your current search or filter settings.'
          }
          action={
            questions.length === 0 ? (
              <Button onClick={() => navigate('/studio/upload')}>Upload Exam</Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setStatusFilter('all')
                  setTypeFilter('all')
                  setTopicFilter('all')
                  setDifficultyFilter('all')
                  setSearchQuery('')
                }}
              >
                Reset Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {paginatedQuestions.map((q) => {
            const exam = examMap.get(q.examId)
            const solution = getSolutionForReview(q.id)
            const isSelected = selectedIds.has(q.id)
            const isBookmarked = bookmarks.has(q.id)
            const isCollapsed = collapsedIds.has(q.id)
            const showAnswerDetails = viewMode === 'review'

            return (
              <Card
                key={q.id}
                id={`explorer-q-${q.id}`}
                className={`transition-all ${
                  isSelected ? 'ring-2 ring-[var(--primary)] border-[var(--primary)]' : ''
                }`}
              >
                {/* Question Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      aria-label={`Select question ${q.questionNumber}`}
                      onClick={() => toggleSelect(q.id)}
                      className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--primary)] border-[var(--primary)] text-white'
                          : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--primary)]'
                      }`}
                    >
                      {isSelected ? <Check className="h-3.5 w-3.5" /> : null}
                    </button>

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-sm text-[var(--primary-strong)]">
                          Q{q.questionNumber}
                        </span>
                        <Badge tone="neutral">{formatQuestionType(q.type)}</Badge>
                        {q.difficulty ? (
                          <Badge
                            tone={
                              q.difficulty === 'easy'
                                ? 'success'
                                : q.difficulty === 'hard'
                                  ? 'danger'
                                  : 'warning'
                            }
                            className="capitalize"
                          >
                            {q.difficulty}
                          </Badge>
                        ) : null}
                        <VerificationStatusBadge
                          status={q.verificationStatus}
                          hasAnswerKey={q.hasAnswerKey}
                        />
                        {q.topics.map((topic) => (
                          <Badge key={topic} tone="secondary">
                            {topic}
                          </Badge>
                        ))}
                      </div>
                      {exam ? (
                        <p className="text-xs text-[var(--muted)]">
                          {exam.title} • {exam.subject}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <CopyQuestionButton question={q} displayNumber={q.questionNumber} />
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => setPdfModal({ examId: q.examId, pageNumber: q.sourcePage })}
                      title="View source PDF page"
                    >
                      <FileText className="h-3.5 w-3.5" /> p.{q.sourcePage}
                    </Button>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(q.id)}
                      aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                      className={`h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                        isBookmarked
                          ? 'bg-[var(--warning-soft)] text-[var(--warning-strong)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCollapse(q.id)}
                      aria-label={isCollapsed ? 'Expand question' : 'Collapse question'}
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronUp className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Question Body */}
                <div className="mt-3 pl-8 space-y-3">
                  <div className="text-sm sm:text-[15px] font-medium text-[var(--text)]">
                    <MathText text={q.text} />
                  </div>

                  {!isCollapsed ? (
                    <>
                      {/* Fill-in-the-blank answer OR Options */}
                      {q.type === 'fill_blank' ? (
                        showAnswerDetails && solution?.acceptedTextAnswers?.length ? (
                          <div className="soft-inset p-3.5 text-sm flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[var(--success-strong)]">
                              Accepted Answer{solution.acceptedTextAnswers.length > 1 ? 's' : ''}:
                            </span>
                            {solution.acceptedTextAnswers.map((ans) => (
                              <Badge key={ans} tone="success" size="md">
                                <MathText text={ans} />
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <div className="soft-inset p-3 text-xs text-[var(--muted)]">
                            Short answer / fill-in-the-blank question.
                          </div>
                        )
                      ) : (
                        <div className="grid sm:grid-cols-2 gap-2.5">
                          {q.options.map((opt) => {
                            const isCorrectOption =
                              showAnswerDetails &&
                              Boolean(solution?.correctOptionIds.includes(opt.id))
                            return (
                              <div
                                key={opt.id}
                                className={`flex items-start gap-2.5 p-3 rounded-xl border text-sm transition-colors ${
                                  isCorrectOption
                                    ? 'bg-[var(--success-soft)] border-[var(--success)] text-[var(--text)]'
                                    : 'bg-[var(--surface-subtle)] border-[var(--border)] text-[var(--text)]'
                                }`}
                              >
                                <span
                                  className={`h-6 w-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                                    isCorrectOption
                                      ? 'bg-[var(--success)] text-[#1A3F32]'
                                      : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)]'
                                  }`}
                                >
                                  {opt.label}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <MathText text={opt.text} />
                                </div>
                                {isCorrectOption ? (
                                  <CheckCircle2 className="h-4 w-4 text-[var(--success-strong)] shrink-0 mt-0.5" />
                                ) : null}
                              </div>
                            )
                          })}
                        </div>
                      )}

                      {/* Review Mode Explanation / Unverified Notice */}
                      {showAnswerDetails ? (
                        solution &&
                        (solution.correctOptionIds.length > 0 ||
                          (solution.acceptedTextAnswers?.length ?? 0) > 0) ? (
                          <div className="soft-inset p-3.5 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--success-strong)] inline-flex items-center gap-1.5">
                                <Sparkles className="h-3.5 w-3.5" />
                                {solution.isVerified
                                  ? 'Verified Answer Key'
                                  : 'Extracted Answer Key (Unverified)'}
                              </span>
                              <span className="text-[var(--muted)]">Source PDF page {q.sourcePage}</span>
                            </div>
                            {solution.explanation ? (
                              <div className="text-[var(--text)] leading-relaxed pt-0.5">
                                <MathText text={solution.explanation} />
                              </div>
                            ) : (
                              <p className="text-[var(--muted)]">
                                No explanation recorded. You can add one in Document Studio.
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="soft-inset p-3 text-xs text-[var(--muted)]">
                            No answer key attached to this question yet (answers are never
                            fabricated).
                          </div>
                        )
                      ) : null}
                    </>
                  ) : null}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-[var(--muted)]">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filteredQuestions.length)} of {filteredQuestions.length}{' '}
            questions
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
            <span className="text-xs font-semibold px-2">
              {safePage} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {/* Floating Selection Action Bar */}
      {selectedIds.size > 0 ? (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 w-full max-w-md">
          <div
            className="soft-card px-4 py-3 flex items-center justify-between gap-3 border-[var(--primary)]"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                aria-label="Clear selection"
                className="h-7 w-7 rounded-lg flex items-center justify-center text-[var(--muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
              <span className="text-sm font-semibold">{selectedIds.size} selected</span>
            </div>
            <Button size="sm" onClick={launchPracticeWithSelected}>
              <PlayCircle className="h-4 w-4" /> Practice Selected ({selectedIds.size})
            </Button>
          </div>
        </div>
      ) : null}

      {/* Source PDF Page Preview Modal */}
      {activePdfExam && pdfModal ? (
        <Modal
          open={Boolean(pdfModal)}
          onClose={() => setPdfModal(null)}
          title={activePdfExam.title}
          description={`Original PDF reference — Page ${pdfModal.pageNumber}`}
          maxWidthClass="max-w-3xl"
        >
          <PdfPreviewPane
            exam={activePdfExam}
            pageNumber={pdfModal.pageNumber}
            onPageChange={(nextPage) => setPdfModal({ ...pdfModal, pageNumber: nextPage })}
          />
        </Modal>
      ) : null}
    </div>
  )
}
