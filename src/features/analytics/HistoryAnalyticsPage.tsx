import {
  CheckCircle2,
  Clock,
  Eye,
  History,
  PlayCircle,
  Target,
  TrendingUp,
} from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { EmptyState } from '@/components/shared/EmptyState'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { formatDuration, formatRelativeDate } from '@/lib/utils'

export function HistoryAnalyticsPage() {
  const { sessions, exams, questions, mistakes, weeklyActivity } = useExamStore()
  const navigate = useNavigate()

  const completedSessions = useMemo(
    () => sessions.filter((s) => s.status === 'completed'),
    [sessions],
  )

  const totalQuestionsAnswered = useMemo(
    () =>
      completedSessions.reduce(
        (sum, s) => sum + s.scoreCorrect + s.scoreIncorrect + s.scoreUngraded,
        0,
      ),
    [completedSessions],
  )

  const totalPracticeSeconds = useMemo(
    () => completedSessions.reduce((sum, s) => sum + s.elapsedSeconds, 0),
    [completedSessions],
  )

  const overallAccuracy = useMemo(() => {
    const correct = completedSessions.reduce((sum, s) => sum + s.scoreCorrect, 0)
    const graded = completedSessions.reduce(
      (sum, s) => sum + s.scoreCorrect + s.scoreIncorrect,
      0,
    )
    return graded > 0 ? Math.round((correct / graded) * 100) : null
  }, [completedSessions])

  const mostPracticedSubjects = useMemo(() => {
    const examMap = new Map(exams.map((e) => [e.id, e]))
    const qMap = new Map(questions.map((q) => [q.id, q]))
    const counts = new Map<string, number>()

    for (const s of completedSessions) {
      for (const qId of s.questionIds) {
        const q = qMap.get(qId)
        const subject = (q && examMap.get(q.examId)?.subject) || 'General'
        counts.set(subject, (counts.get(subject) ?? 0) + 1)
      }
    }

    return Array.from(counts.entries())
      .map(([subject, count]) => ({ subject, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
  }, [completedSessions, exams, questions])

  const weakestTopics = useMemo(() => {
    const qMap = new Map(questions.map((q) => [q.id, q]))
    const stats = new Map<string, { correct: number; total: number }>()

    for (const s of completedSessions) {
      for (const qId of s.questionIds) {
        const rec = s.answers[qId]
        if (rec?.isCorrect === null || rec?.isCorrect === undefined) continue
        const q = qMap.get(qId)
        if (!q) continue
        for (const topic of q.topics) {
          const prev = stats.get(topic) ?? { correct: 0, total: 0 }
          prev.total += 1
          if (rec.isCorrect) prev.correct += 1
          stats.set(topic, prev)
        }
      }
    }

    return Array.from(stats.entries())
      .map(([topic, v]) => ({
        topic,
        accuracy: Math.round((v.correct / v.total) * 100),
        total: v.total,
      }))
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 5)
  }, [completedSessions, questions])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">History & Analytics</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Track your learning consistency, strongest subjects, and topics needing extra review.
          </p>
        </div>
        <Button onClick={() => navigate('/practice')}>
          <PlayCircle className="h-4 w-4" /> New Practice Session
        </Button>
      </div>

      {/* Analytics KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Questions Answered', value: totalQuestionsAnswered, icon: CheckCircle2 },
          {
            label: 'Overall Accuracy',
            value: overallAccuracy === null ? '—' : `${overallAccuracy}%`,
            icon: Target,
          },
          { label: 'Practice Time', value: formatDuration(totalPracticeSeconds), icon: Clock },
          { label: 'Total Sessions', value: completedSessions.length, icon: TrendingUp },
        ].map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                <span>{item.label}</span>
                <Icon className="h-4 w-4 text-[var(--primary-strong)]" />
              </div>
              <p className="font-display text-2xl font-bold">{item.value}</p>
            </Card>
          )
        })}
      </div>

      {/* Charts & Breakdowns */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>Weekly Study Activity</CardTitle>
              <CardDescription>Questions practiced each day over the past week.</CardDescription>
            </div>
          </CardHeader>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyActivity} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'var(--muted)' }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                />
                <Tooltip
                  cursor={{ fill: 'var(--primary-soft)' }}
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="questionsAnswered"
                  name="Questions Answered"
                  fill="var(--primary)"
                  radius={[8, 8, 4, 4]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Most Practiced Subjects</CardTitle>
            </CardHeader>
            {mostPracticedSubjects.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                Complete a practice session to see subject statistics.
              </p>
            ) : (
              <div className="space-y-2.5">
                {mostPracticedSubjects.map((s) => (
                  <div key={s.subject} className="flex items-center justify-between text-sm">
                    <span className="truncate">{s.subject}</span>
                    <Badge tone="secondary">{s.count} Qs</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Weakest Topics</CardTitle>
            </CardHeader>
            {weakestTopics.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                No graded topic statistics yet. ({mistakes.filter((m) => !m.mastered).length}{' '}
                pending mistakes)
              </p>
            ) : (
              <div className="space-y-2.5">
                {weakestTopics.map((t) => (
                  <div key={t.topic} className="flex items-center justify-between text-sm">
                    <span className="truncate">{t.topic}</span>
                    <Badge tone={t.accuracy < 60 ? 'danger' : 'warning'}>{t.accuracy}%</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Session History List */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Practice & Exam History</CardTitle>
            <CardDescription>Review past results or resume incomplete sessions.</CardDescription>
          </div>
        </CardHeader>

        {sessions.length === 0 ? (
          <EmptyState
            icon={<History className="h-7 w-7" />}
            title="No Practice History Yet"
            description="Your completed and in-progress practice sessions will appear here."
            action={<Button onClick={() => navigate('/practice')}>Start Your First Session</Button>}
          />
        ) : (
          <div className="space-y-3">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                className="soft-inset p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm truncate">{sess.title}</span>
                    <Badge
                      tone={sess.mode === 'exam' ? 'warning' : 'primary'}
                      className="capitalize"
                    >
                      {sess.mode}
                    </Badge>
                    <Badge tone={sess.status === 'completed' ? 'success' : 'neutral'}>
                      {sess.status === 'completed' ? 'Completed' : 'In Progress'}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    {sess.questionIds.length} questions •{' '}
                    {sess.status === 'completed'
                      ? `${sess.accuracyPercent}% accuracy (${sess.scoreCorrect} correct, ${sess.scoreIncorrect} wrong)`
                      : 'Interrupted — ready to resume'}{' '}
                    • {formatDuration(sess.elapsedSeconds)} • {formatRelativeDate(sess.startedAt)}
                  </p>
                </div>

                <div className="shrink-0">
                  {sess.status === 'completed' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/results/${sess.id}`)}
                    >
                      <Eye className="h-4 w-4" /> View Results
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => navigate(`/practice/session/${sess.id}`)}
                    >
                      <PlayCircle className="h-4 w-4" /> Resume
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
