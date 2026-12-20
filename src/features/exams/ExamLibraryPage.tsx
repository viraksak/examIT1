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
        <div className="violet-hero p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
              style={{
                backgroundColor: 'var(--hero-pill-bg)',
                color: 'var(--hero-pill-fg)',
              }}
            >
              Resume Practice
            </span>
            <p className="font-display font-bold text-base truncate">
              {latestInProgress.title}
            </p>
            <p className="text-xs opacity-85 flex items-center gap-2">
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
          <button
            type="button"
            onClick={() => navigate(`/practice/session/${latestInProgress.id}`)}
            className="h-10 px-5 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-transform active:scale-95"
            style={{
              backgroundColor: 'var(--hero-pill-bg)',
              color: 'var(--hero-pill-fg)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Resume
          </button>
        </div>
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
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-[var(--panel)] border border-[var(--border)]">
          <button
            type="button"
            onClick={() => handleSubjectChange('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${
              subjectFilter === 'all'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--muted)] hover:text-[var(--fg)]'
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
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--muted)] hover:text-[var(--fg)]'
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
        /* High-Contrast Violet Noir Content Sheet for Dense Exam Rows */
        <div className="violet-sheet overflow-hidden divide-y divide-[var(--sheet-border)]">
          {filteredExams.map((exam) => (
            <div
              key={exam.id}
              className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-black/[0.02] transition-colors"
            >
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                <div
                  className="h-11 w-11 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: 'var(--sheet-icon-bg)',
                    color: 'var(--sheet-icon-fg)',
                  }}
                >
                  <FileText className="h-5 w-5" />
                </div>

                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display font-bold text-base leading-snug text-[var(--sheet-fg)]">
                      {exam.title}
                    </h2>
                    {exam.isSample ? <Badge tone="secondary">Sample</Badge> : null}
                    <ProcessingStatusBadge status={exam.processingStatus} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sheet-muted)]">
                    <span className="font-semibold text-[var(--sheet-fg)]">{exam.subject}</span>
                    <span>•</span>
                    <span>{exam.examType}</span>
                    <span>•</span>
                    <span>{exam.academicYear}</span>
                    <span>•</span>
                    <span>
                      {exam.questionCount} Qs ({exam.verifiedCount} verified)
                    </span>
                    <span>•</span>
                    <span>{formatRelativeDate(exam.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 pl-14 lg:pl-0">
                <button
                  type="button"
                  onClick={() => setPreviewExam({ exam, page: 1 })}
                  className="h-9 px-3.5 rounded-full text-xs font-semibold border border-[var(--sheet-border)] bg-white text-[var(--sheet-fg)] hover:border-[#7C3AED] inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                >
                  <FileText className="h-3.5 w-3.5" /> View PDF
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/explorer?examId=${exam.id}`)}
                  className="h-9 px-3.5 rounded-full text-xs font-semibold bg-[#E9E1FD] text-[#2E1065] hover:brightness-95 inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                >
                  <Compass className="h-3.5 w-3.5" /> All Questions
                </button>
                {inProgressByExam.has(exam.id) ? (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/practice/session/${inProgressByExam.get(exam.id)!.id}`)
                    }
                    className="h-9 px-3.5 rounded-full text-xs font-semibold bg-[#1A1033] text-[#B79CFF] hover:brightness-110 inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Resume
                  </button>
                ) : null}
                <button
                  type="button"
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
                  className="h-9 px-4 rounded-full text-xs font-bold bg-[#7C3AED] text-white hover:bg-[#6D28D9] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                >
                  <PlayCircle className="h-3.5 w-3.5" /> Practice
                </button>
              </div>
            </div>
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
