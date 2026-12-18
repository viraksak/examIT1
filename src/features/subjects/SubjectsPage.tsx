import { ArrowRight, BookOpen, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'

interface SubjectSummary {
  name: string
  examCount: number
}

export function SubjectsPage() {
  const { subjects: managedSubjects, exams } = useExamStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text)]">
            All Subjects
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Choose a subject to view its examination papers and start practicing.
          </p>
        </div>

        <div className="w-full sm:w-72 relative">
          <Search className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            className="pl-10"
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
              padding="none"
              className="overflow-hidden flex flex-col justify-between cursor-pointer group"
              onClick={() => navigate(`/exams?subject=${encodeURIComponent(subject.name)}`)}
            >
              <div className="h-1.5 w-full bg-[var(--primary)]/85 group-hover:bg-[var(--primary)] transition-colors" />
              <div className="p-5 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="h-11 w-11 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center shrink-0">
                    <BookOpen className="h-5 w-5" />
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[var(--text)] leading-snug group-hover:text-[var(--primary)] transition-colors">
                      {subject.name}
                    </h2>
                    <p className="text-xs font-medium text-[var(--muted)] mt-1">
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
                    className="rounded-full px-4"
                    disabled={subject.examCount === 0}
                    onClick={() => navigate(`/exams?subject=${encodeURIComponent(subject.name)}`)}
                  >
                    View <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
