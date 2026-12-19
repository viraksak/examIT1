import { BookOpen, Clock, Compass, FileText, PlayCircle, RotateCcw, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { ProcessingStatusBadge } from '@/components/shared/StatusBadge'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Select } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { PdfPreviewPane } from '@/features/document-studio/PdfPreviewPane'
import { formatDuration, formatRelativeDate } from '@/lib/utils'
import type { Exam } from '@/types/exam'

export function ExamLibraryPage() {
  const { exams, questions, sessions, startPracticeSession, requireAuth } = useExamStore()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const publishedExams = useMemo(() => exams.filter((e) => e.isPublic), [exams])
  const inProgressByExam = useMemo(() => {
    const map = new Map<string, (typeof sessions)[number]>()
    for (const s of sessions) {
      if (s.status === 'in_progress' && s.examId && !map.has(s.examId)) {
        map.set(s.examId, s)
      }
    }
    return map
  }, [sessions])
  const latestInProgress = useMemo(
    () => sessions.find((s) => s.status === 'in_progress'),
    [sessions],
  )

  const [query, setQuery] = useState(searchParams.get('q') ?? '')
  const [subjectFilter, setSubjectFilter] = useState(searchParams.get('subject') ?? 'all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'questions'>('recent')
  const [previewExam, setPreviewExam] = useState<{ exam: Exam; page: number } | null>(null)

  const handleSubjectChange = (next: string) => {
    setSubjectFilter(next)
    if (next === 'all') {
      searchParams.delete('subject')
      setSearchParams(searchParams, { replace: true })
    } else {
      setSearchParams({ subject: next }, { replace: true })
    }
  }

  const subjects = useMemo(
    () => Array.from(new Set(publishedExams.map((e) => e.subject))).sort(),
    [publishedExams],
  )

  const filteredExams = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = publishedExams.filter((exam) => {
      if (subjectFilter !== 'all' && exam.subject !== subjectFilter) return false
      if (typeFilter !== 'all' && exam.examType !== typeFilter) return false
      if (!q) return true
      return (
        exam.title.toLowerCase().includes(q) ||
        exam.subject.toLowerCase().includes(q) ||
        exam.university.toLowerCase().includes(q) ||
        exam.academicYear.toLowerCase().includes(q)
      )
    })

    return list.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title)
      if (sortBy === 'questions') return b.questionCount - a.questionCount
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [publishedExams, query, subjectFilter, typeFilter, sortBy])

  return (
    <div className="space-y-6">
      {latestInProgress ? (
        <Card
          padding="sm"
          className="border-[var(--primary)]/40 bg-[var(--primary-soft)]/55 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge tone="primary">Resume Practice</Badge>
              <span className="font-display font-bold text-sm truncate">
                {latestInProgress.title}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)] flex items-center gap-2">
              <span>
                {
                  Object.values(latestInProgress.answers).filter(
                    (a) =>
                      (a.selectedOptionIds?.length ?? 0) > 0 ||
                      (a.textAnswer?.trim().length ?? 0) > 0,
                  ).length
                }
                /{latestInProgress.questionIds.length} answered
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> {formatDuration(latestInProgress.elapsedSeconds)}
              </span>
            </p>
          </div>
          <Button
            size="sm"
            className="rounded-full px-4 shrink-0"
            onClick={() => navigate(`/practice/session/${latestInProgress.id}`)}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Resume
          </Button>
        </Card>
      ) : null}

      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">
          {subjectFilter === 'all' ? 'Published Exams' : subjectFilter}
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Open the original exam PDF, browse all extracted questions, or start an interactive
          practice session.
        </p>
      </div>

      {/* Subject Filter Pills */}
      {subjects.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSubjectChange('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              subjectFilter === 'all'
                ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--text)]'
            }`}
          >
            All Subjects ({publishedExams.length})
          </button>
          {subjects.map((sub) => {
            const count = publishedExams.filter((e) => e.subject === sub).length
            const active = subjectFilter === sub
            return (
              <button
                key={sub}
                type="button"
                onClick={() => handleSubjectChange(sub)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                    : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--text)]'
                }`}
              >
                {sub} ({count})
              </button>
            )
          })}
        </div>
      ) : null}

      {/* Search & Filter Bar */}
      <Card padding="sm" className="grid sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 relative">
          <Search className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            className="pl-10"
            placeholder="Search by title, subject, university, year…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="sm:col-span-3">
          <Select value={subjectFilter} onChange={(e) => handleSubjectChange(e.target.value)}>
            <option value="all">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="all">All Types</option>
            <option value="Midterm">Midterm</option>
            <option value="Final">Final</option>
            <option value="Quiz">Quiz</option>
            <option value="Practice">Practice</option>
            <option value="Other">Other</option>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'questions')}
          >
            <option value="recent">Newest first</option>
            <option value="title">Title A–Z</option>
            <option value="questions">Most questions</option>
          </Select>
        </div>
      </Card>

      {/* Exam Cards */}
      {filteredExams.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-7 w-7" />}
          title="No Matching Published Exams"
          description="Try selecting another subject or clearing your search filters."
          action={
            subjectFilter !== 'all' ? (
              <Button variant="outline" onClick={() => handleSubjectChange('all')}>
                View All Subjects
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredExams.map((exam) => (
            <Card
              key={exam.id}
              hoverable
              className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display font-bold text-base leading-snug">{exam.title}</h2>
                  {exam.isSample ? <Badge tone="secondary">Sample</Badge> : null}
                  <ProcessingStatusBadge status={exam.processingStatus} />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone="primary">{exam.subject}</Badge>
                  <Badge tone="neutral">{exam.examType}</Badge>
                  <Badge tone="neutral">{exam.academicYear}</Badge>
                  <Badge tone="neutral">
                    {exam.questionCount} Qs ({exam.verifiedCount} verified)
                  </Badge>
                  <span className="text-[11px] text-[var(--muted)] ml-1">
                    • {formatRelativeDate(exam.createdAt)}
                  </span>
                </div>

                {exam.description ? (
                  <p className="text-xs text-[var(--muted)] line-clamp-1 leading-relaxed">
                    {exam.description}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[var(--border)]">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setPreviewExam({ exam, page: 1 })}
                >
                  <FileText className="h-3.5 w-3.5" /> View PDF
                </Button>
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() => navigate(`/explorer?examId=${exam.id}`)}
                >
                  <Compass className="h-3.5 w-3.5" /> All Questions
                </Button>
                {inProgressByExam.has(exam.id) ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      navigate(`/practice/session/${inProgressByExam.get(exam.id)!.id}`)
                    }
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Resume
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  disabled={exam.questionCount === 0}
                  onClick={() => {
                    const examQuestionIds = questions
                      .filter((q) => q.examId === exam.id)
                      .sort((a, b) => a.questionNumber - b.questionNumber)
                      .map((q) => q.id)
                    if (examQuestionIds.length === 0) return
                    requireAuth(() => {
                      const session = startPracticeSession({
                        examId: exam.id,
                        title: exam.title,
                        questionIds: examQuestionIds,
                        mode: 'practice',
                        questionOrder: 'original',
                        answerOrder: 'original',
                        timeLimitMinutes: null,
                      })
                      navigate(`/practice/session/${session.id}`)
                    })
                  }}
                >
                  <PlayCircle className="h-3.5 w-3.5" /> Practice
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Read-only PDF Preview Modal for Students */}
      {previewExam ? (
        <Modal
          open={Boolean(previewExam)}
          onClose={() => setPreviewExam(null)}
          title={previewExam.exam.title}
          description={`${previewExam.exam.subject} • Original Examination Reference`}
          maxWidthClass="max-w-3xl"
        >
          <PdfPreviewPane
            exam={previewExam.exam}
            pageNumber={previewExam.page}
            onPageChange={(page) => setPreviewExam({ ...previewExam, page })}
          />
        </Modal>
      ) : null}
    </div>
  )
}
