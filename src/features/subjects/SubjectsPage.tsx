import { ArrowRight, BookOpen, Clock, PlayCircle, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { formatDuration } from '@/lib/utils'

interface SubjectSummary {
  name: string
  examCount: number
}

export function SubjectsPage() {
  const { subjects: managedSubjects, exams, sessions } = useExamStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const inProgressSession = useMemo(
    () => sessions.find((s) => s.status === 'in_progress'),
    [sessions],
  )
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
      )}
    </div>
  )
}
