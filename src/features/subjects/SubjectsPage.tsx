import { BookOpen, Compass, FileText, PlayCircle, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
  examIds: string[]
}

export function SubjectsPage() {
  const { subjects: managedSubjects, exams, questions, startPracticeSession } = useExamStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const publishedExams = useMemo(() => exams.filter((e) => e.isPublic), [exams])

  const subjects = useMemo<SubjectSummary[]>(() => {
    const map = new Map<string, SubjectSummary>()
    for (const subName of managedSubjects) {
      map.set(subName, {
        name: subName,
        examCount: 0,
        questionCount: 0,
        verifiedCount: 0,
        examIds: [],
      })
    }
    for (const exam of publishedExams) {
      const name = exam.subject.trim() || 'General'
      const existing = map.get(name) ?? {
        name,
        examCount: 0,
        questionCount: 0,
        verifiedCount: 0,
        examIds: [],
      }
      existing.examCount += 1
      existing.questionCount += exam.questionCount
      existing.verifiedCount += exam.verifiedCount
      existing.examIds.push(exam.id)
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
            Choose a subject to review past examination papers, explore all QCM questions, and
            practice.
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
              ? 'Subjects added by administrators will appear here.'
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
          {filteredSubjects.map((subject) => {
            const subjectQuestionIds = questions
              .filter((q) => subject.examIds.includes(q.examId))
              .map((q) => q.id)

            return (
              <Card
                key={subject.name}
                hoverable
                className="flex flex-col justify-between gap-5 cursor-pointer"
                onClick={() => navigate(`/exams?subject=${encodeURIComponent(subject.name)}`)}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="h-11 w-11 rounded-2xl bg-[var(--primary-soft)] text-[var(--primary-strong)] flex items-center justify-center shrink-0">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <Badge tone={subject.examCount > 0 ? 'primary' : 'neutral'}>
                      {subject.examCount} {subject.examCount === 1 ? 'exam' : 'exams'}
                    </Badge>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-[var(--text)] leading-snug">
                      {subject.name}
                    </h2>
                    <p className="text-xs text-[var(--muted)] mt-1">
                      {subject.questionCount} questions • {subject.verifiedCount} verified
                    </p>
                  </div>
                </div>

                <div
                  className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={subject.examCount === 0}
                    onClick={() => navigate(`/exams?subject=${encodeURIComponent(subject.name)}`)}
                  >
                    <FileText className="h-3.5 w-3.5" /> Exams
                  </Button>
                  <Button
                    size="xs"
                    variant="soft"
                    disabled={subjectQuestionIds.length === 0}
                    onClick={() =>
                      navigate(`/explorer?subject=${encodeURIComponent(subject.name)}`)
                    }
                  >
                    <Compass className="h-3.5 w-3.5" /> Questions
                  </Button>
                  <Button
                    size="xs"
                    disabled={subjectQuestionIds.length === 0}
                    onClick={() => {
                      const session = startPracticeSession({
                        title: `${subject.name} — Practice`,
                        questionIds: subjectQuestionIds,
                        mode: 'practice',
                        questionOrder: 'original',
                        answerOrder: 'original',
                        timeLimitMinutes: null,
                      })
                      navigate(`/practice/session/${session.id}`)
                    }}
                  >
                    <PlayCircle className="h-3.5 w-3.5" /> Practice
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
