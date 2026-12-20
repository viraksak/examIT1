import { ArrowRight, BookOpen, Clock, Compass, PlayCircle, RotateCcw, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { cn, formatDuration } from '@/lib/utils'

interface SubjectSummary {
  name: string
  examCount: number
}

export function SubjectsPage() {
  const {
    subjects: managedSubjects,
    exams,
    questions,
    sessions,
    startPracticeSession,
    requireAuth,
  } = useExamStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [selectedMobileSubject, setSelectedMobileSubject] = useState<string | null>(null)

  const inProgressSession = useMemo(
    () => sessions.find((s) => s.status === 'in_progress'),
    [sessions],
  )
  const inProgressByExam = useMemo(() => {
    const map = new Map<string, (typeof sessions)[number]>()
    for (const s of sessions) {
      if (s.status === 'in_progress' && s.examId && !map.has(s.examId)) {
        map.set(s.examId, s)
      }
    }
    return map
  }, [sessions])
  const inProgressAnswered = useMemo(() => {
    if (!inProgressSession) return 0
    return Object.values(inProgressSession.answers).filter(
      (a) => (a.selectedOptionIds?.length ?? 0) > 0 || (a.textAnswer?.trim().length ?? 0) > 0,
    ).length
  }, [inProgressSession])
  const inProgressPercent = useMemo(() => {
    if (!inProgressSession || inProgressSession.questionIds.length === 0) return 0
    return Math.round((inProgressAnswered / inProgressSession.questionIds.length) * 100)
  }, [inProgressSession, inProgressAnswered])

  const publishedExams = useMemo(() => exams.filter((e) => e.isPublic), [exams])

  const subjects = useMemo<SubjectSummary[]>(() => {
    const map = new Map<string, SubjectSummary>()
    for (const subName of managedSubjects) {
      map.set(subName, {
        name: subName,
        examCount: 0,
      })
    }
    for (const exam of publishedExams) {
      const name = exam.subject.trim() || 'General'
      const existing = map.get(name) ?? {
        name,
        examCount: 0,
      }
      existing.examCount += 1
      map.set(name, existing)
    }

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [managedSubjects, publishedExams])

  const filteredSubjects = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return subjects
    return subjects.filter((s) => s.name.toLowerCase().includes(q))
  }, [subjects, query])

  const activeMobileSubject = useMemo(() => {
    if (filteredSubjects.length === 0) return null
    if (selectedMobileSubject && filteredSubjects.some((s) => s.name === selectedMobileSubject)) {
      return filteredSubjects.find((s) => s.name === selectedMobileSubject) ?? filteredSubjects[0]
    }
    return filteredSubjects[0]
  }, [filteredSubjects, selectedMobileSubject])

  const activeMobileExams = useMemo(() => {
    if (!activeMobileSubject) return []
    return publishedExams
      .filter((e) => (e.subject.trim() || 'General') === activeMobileSubject.name)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [publishedExams, activeMobileSubject])

  return (
    <div className="space-y-6">
      {/* Violet Noir Featured Hero Banner for Resume Practice */}
      {inProgressSession ? (
        <div className="violet-hero p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0 flex-1">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
              style={{
                backgroundColor: 'var(--hero-pill-bg)',
                color: 'var(--hero-pill-fg)',
              }}
            >
              In Progress · {inProgressPercent}%
            </span>
            <h2 className="font-display text-lg sm:text-xl font-bold truncate">
              {inProgressSession.title}
            </h2>
            <div className="flex items-center gap-3 text-xs opacity-85">
              <span>
                {inProgressAnswered}/{inProgressSession.questionIds.length} answered
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {formatDuration(inProgressSession.elapsedSeconds)}
              </span>
            </div>
            <div className="h-2 max-w-sm rounded-full bg-black/15 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, inProgressPercent)}%`,
                  backgroundColor: 'var(--hero-pill-bg)',
                }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate(`/practice/session/${inProgressSession.id}`)}
            className="h-11 px-5 rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-transform active:scale-95"
            style={{
              backgroundColor: 'var(--hero-pill-bg)',
              color: 'var(--hero-pill-fg)',
            }}
          >
            <PlayCircle className="h-4 w-4" /> Resume Practice
          </button>
        </div>
      ) : null}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--fg)]">
            All Subjects
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Choose a subject to view its examination papers and start practicing.
          </p>
        </div>

        <div className="w-full sm:w-72 relative">
          <Search className="h-4 w-4 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            className="pl-11"
            placeholder="Search subjects…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Subject Grid */}
      {filteredSubjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-7 w-7" />}
          title={subjects.length === 0 ? 'No Subjects Available Yet' : 'No Matching Subjects'}
          description={
            subjects.length === 0
              ? 'Add a subject folder under public/exams/ to see it here.'
              : 'Try a different search keyword.'
          }
          action={
            query ? (
              <Button variant="outline" onClick={() => setQuery('')}>
                Clear Search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Mobile Segmented Tabs for Subjects */}
          <div className="sm:hidden space-y-4">
            <div
              role="tablist"
              aria-label="Subjects"
              className="flex items-center gap-1 p-1 rounded-full bg-[var(--panel)] border border-[var(--border)] overflow-x-auto no-scrollbar"
            >
              {filteredSubjects.map((subject) => {
                const isSelected = activeMobileSubject?.name === subject.name
                return (
                  <button
                    key={subject.name}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedMobileSubject(subject.name)}
                    className={cn(
                      'flex-1 shrink-0 whitespace-nowrap px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer active:scale-95',
                      isSelected
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                        : 'text-[var(--muted)] hover:text-[var(--fg)]',
                    )}
                  >
                    {subject.name}
                  </button>
                )
              })}
            </div>

            {activeMobileSubject ? (
              <div className="space-y-3">
                <Card className="flex items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-full bg-[var(--primary-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                      <BookOpen className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-bold text-[var(--fg)] truncate">
                        {activeMobileSubject.name}
                      </h2>
                      <p className="text-xs font-medium text-[var(--muted)]">
                        {activeMobileSubject.examCount}{' '}
                        {activeMobileSubject.examCount === 1 ? 'exam' : 'exams'}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    disabled={activeMobileSubject.examCount === 0}
                    onClick={() =>
                      navigate(`/exams?subject=${encodeURIComponent(activeMobileSubject.name)}`)
                    }
                  >
                    View <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Card>

                {activeMobileExams.length > 0 ? (
                  <div className="violet-sheet overflow-hidden divide-y divide-[var(--sheet-border)]">
                    {activeMobileExams.map((exam) => {
                      const examQuestions = questions.filter((q) => q.examId === exam.id)
                      const existingSession = inProgressByExam.get(exam.id)
                      return (
                        <div key={exam.id} className="p-4 space-y-3">
                          <div className="min-w-0">
                            <h3 className="font-display text-sm font-bold text-[var(--sheet-fg)] leading-snug">
                              {exam.title}
                            </h3>
                            <p className="text-xs text-[var(--sheet-muted)] mt-0.5">
                              {exam.examType} · {exam.academicYear} · {examQuestions.length} Qs
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1 bg-white text-[#1A1033] border-[#E4DCFA] hover:bg-[#F5F2FF]"
                              onClick={() => navigate(`/explorer?examId=${exam.id}`)}
                            >
                              <Compass className="h-3.5 w-3.5" /> Questions
                            </Button>

                            {existingSession ? (
                              <Button
                                size="sm"
                                className="flex-1"
                                onClick={() =>
                                  requireAuth(() =>
                                    navigate(`/practice/session/${existingSession.id}`),
                                  )
                                }
                              >
                                <RotateCcw className="h-3.5 w-3.5" /> Resume
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                className="flex-1"
                                disabled={examQuestions.length === 0}
                                onClick={() =>
                                  requireAuth(() => {
                                    const session = startPracticeSession({
                                      examId: exam.id,
                                      title: exam.title,
                                      questionIds: examQuestions.map((q) => q.id),
                                      mode: 'practice',
                                      questionOrder: 'original',
                                      answerOrder: 'original',
                                      timeLimitMinutes: null,
                                    })
                                    navigate(`/practice/session/${session.id}`)
                                  })
                                }
                              >
                                <PlayCircle className="h-3.5 w-3.5" /> Practice
                              </Button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Tablet & Desktop Subject Grid */}
          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSubjects.map((subject) => (
              <Card
                key={subject.name}
                hoverable
                className="flex flex-col justify-between gap-5 cursor-pointer group"
                onClick={() => navigate(`/exams?subject=${encodeURIComponent(subject.name)}`)}
              >
                <div className="space-y-3.5">
                  <div className="h-12 w-12 rounded-full bg-[var(--primary-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <BookOpen className="h-5 w-5" />
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[var(--fg)] leading-snug group-hover:text-[var(--accent)] transition-colors">
                      {subject.name}
                    </h2>
                    <p className="text-xs font-medium text-[var(--muted)] mt-1">
                      {subject.examCount} {subject.examCount === 1 ? 'exam' : 'exams'}
                    </p>
                  </div>
                </div>

                <div
                  className="pt-3.5 border-t border-[var(--border)] flex justify-end"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    size="sm"
                    disabled={subject.examCount === 0}
                    onClick={() => navigate(`/exams?subject=${encodeURIComponent(subject.name)}`)}
                  >
                    View <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
