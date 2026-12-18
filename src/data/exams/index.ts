import {
  GENERATED_EXAMS,
  GENERATED_QUESTIONS,
  GENERATED_SOLUTIONS,
  GENERATED_SUBJECTS,
} from '@/data/exams/generatedExams'
import type { Exam, Question, QuestionSolution } from '@/types/exam'

/**
 * ============================================================================
 * PROJECT EXAMS REGISTRY
 * ============================================================================
 *
 * Easiest workflow (upload & push):
 * 1. Drop your exam PDF/JPG/PNG into: public/exams/<Subject Name>/
 *    (e.g. public/exams/Machine Learning/Midterm_2025.pdf)
 * 2. Run `npm run sync-exams` (also runs automatically on `npm run dev` & `npm run build`).
 * 3. `git add . && git commit -m "Add exam" && git push`.
 */

const EXTRA_SUBJECTS: string[] = ['Machine Learning']
const EXTRA_EXAMS: Exam[] = []
const EXTRA_QUESTIONS: Question[] = []
const EXTRA_SOLUTIONS: Record<string, QuestionSolution> = {}

export const PROJECT_SUBJECTS: string[] = Array.from(
  new Set([...EXTRA_SUBJECTS, ...GENERATED_SUBJECTS]),
).sort((a, b) => a.localeCompare(b))

export const PROJECT_EXAMS: Exam[] = [...GENERATED_EXAMS, ...EXTRA_EXAMS]

export const PROJECT_QUESTIONS: Question[] = [...GENERATED_QUESTIONS, ...EXTRA_QUESTIONS]

export const PROJECT_SOLUTIONS: Record<string, QuestionSolution> = {
  ...GENERATED_SOLUTIONS,
  ...EXTRA_SOLUTIONS,
}
