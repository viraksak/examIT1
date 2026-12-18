import { ArrowRight, BookOpen, CheckCircle2, Search, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'

interface SubjectSummary {
  name: string
  examCount: number
  questionCount: number
  verifiedCount: number
}

export function SubjectsPage() {
  const { user, subjects: managedSubjects, exams, questions, sessions } = useExamStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const publishedExams = useMemo(() => exams.filter((e) => e.isPublic), [exams])
  const completedSessions = useMemo(
    () => sessions.filter((s) => s.status === 'completed').length,
    [sessions],
  )
  const verifiedQuestions = useMemo(
    () => questions.filter((q) => q.verificationStatus === 'verified').length,
    [questions],
  )

  const subjects = useMemo<SubjectSummary[]>(() => {
    const map = new Map<string, SubjectSummary>()
    for (const subName of managedSubjects) {
      map.set(subName, {
        name: subName,
        examCount: 0,
        questionCount: 0,
        verifiedCount: 0,
      })
    }
    for (const exam of publishedExams) {
      const name = exam.subject.trim() || 'General'
      const existing = map.get(name) ?? {
        name,
        examCount: 0,
        questionCount: 0,
        verifiedCount: 0,
      }
      existing.examCount += 1
      existing.questionCount += exam.questionCount
      existing.verifiedCount += exam.verifiedCount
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
      {/* Welcome Hero Banner Card */}
      <Card padding="lg" className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3">
          <Badge tone="primary" size="md">
            <Sparkles className="h-3.5 w-3.5" /> Student Workspace
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
            Hello{user ? `, ${user.fullName}` : ', Student'}!
          </h1>
          <p className="text-sm text-[var(--muted)] max-w-xl leading-relaxed">
            Your university past examinations are organized by subject and ready for interactive
            QCM practice.
          </p>
          <Link
            to="/exams"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--primary-strong)] hover:underline pt-1"
          >
            Browse all exams <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Clean Geometric Accent Card matching reference */}
        <div className="hidden sm:flex items-center justify-center shrink-0">
          <div className="relative h-28 w-36 rounded-3xl bg-[var(--primary-soft)] flex items-center justify-center">
            <div className="h-16 w-24 rounded-2xl bg-[var(--surface)] border-2 border-[var(--primary)] flex items-center justify-center shadow-sm">
              <CheckCircle2 className="h-7 w-7 text-[var(--success)]" />
            </div>
            <span className="absolute -bottom-2 -right-2 px-2.5 py-1 rounded-xl bg-[var(--sidebar-panel)] text-white text-xs font-bold shadow-md">
              QCM
            </span>
          </div>
        </div>
      </Card>

      {/* Compact 4-Metric KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="sm" className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Subjects
          </p>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-[var(--primary-strong)]">
              {subjects.length}
            </span>
            <span className="text-xs text-[var(--muted)]">available</span>
          </div>
        </Card>

        <Card padding="sm" className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Total Exams
          </p>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-[var(--success-strong)]">
              {publishedExams.length}
            </span>
            <span className="text-xs text-[var(--muted)]">papers</span>
          </div>
        </Card>

        <Card padding="sm" className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Verified QCMs
          </p>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-[var(--warning-strong)]">
              {verifiedQuestions}
            </span>
            <span className="text-xs text-[var(--muted)]">questions</span>
          </div>
        </Card>

        <Card padding="sm" className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            Completed
          </p>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold text-[var(--text)]">
              {completedSessions}
            </span>
            <span className="text-xs text-[var(--muted)]">sessions</span>
          </div>
        </Card>
      </div>

      {/* Subjects Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <h2 className="font-display text-xl font-bold text-[var(--text)]">All Subjects</h2>
        <div className="w-full sm:w-64 relative">
          <Search className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            className="pl-10"
            placeholder="Filter subjects…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Subject Cards Grid */}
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
              className="flex flex-col justify-between gap-5 cursor-pointer"
              onClick={() => navigate(`/exams?subject=${encodeURIComponent(subject.name)}`)}
            >
              <div className="space-y-3">
                <div className="h-11 w-11 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-strong)] flex items-center justify-center shrink-0">
                  <BookOpen className="h-5 w-5" />
                </div>

                <div>
                  <h3 className="font-display text-lg font-bold text-[var(--text)] leading-snug">
                    {subject.name}
                  </h3>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    {subject.examCount} {subject.examCount === 1 ? 'exam' : 'exams'}
                  </p>
                </div>
              </div>

              <div
                className="pt-3 border-t border-[var(--border)] flex justify-end"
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
