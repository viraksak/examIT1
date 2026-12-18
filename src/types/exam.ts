export type ExamType = 'Midterm' | 'Final' | 'Quiz' | 'Practice' | 'Other'

export type ProcessingStatus =
  | 'uploaded'
  | 'processing'
  | 'extracted'
  | 'needs_review'
  | 'verified'
  | 'failed'

export type QuestionType = 'multiple_choice' | 'multiple_select' | 'true_false' | 'fill_blank'

export type DifficultyLevel = 'easy' | 'medium' | 'hard'

export type VerificationStatus = 'unverified' | 'needs_review' | 'verified'

export type UserRole = 'student' | 'admin'

export interface UserProfile {
  id: string
  email: string
  fullName: string
  university?: string
  role: UserRole
  avatarInitials: string
  createdAt: string
}

export interface University {
  id: string
  name: string
  country?: string
}

export interface Subject {
  id: string
  name: string
  code?: string
  universityId?: string
}

export interface ExamDocument {
  id: string
  examId: string
  fileName: string
  mimeType: string
  fileSize: number
  pageCount: number
  isScanned: boolean
  ocrApplied: boolean
  storageUrl?: string
  /** Local object URL or data URL for previewing uploaded PDFs/images in the browser */
  localDataUrl?: string
  uploadedAt: string
}

export interface ExamPage {
  id: string
  documentId: string
  pageNumber: number
  extractedText: string
  confidence?: number
  imageDataUrl?: string
}

export interface QuestionOption {
  id: string
  questionId: string
  label: string // 'A', 'B', 'C', 'D', ...
  text: string
  orderIndex: number
}

/**
 * Stored separately from Question so Exam Mode never leaks correct answers
 * to the practice runner until permitted (or server-graded via Supabase Edge Function).
 */
export interface QuestionSolution {
  id: string
  questionId: string
  correctOptionIds: string[]
  acceptedTextAnswers?: string[]
  explanation?: string
  isVerified: boolean
  verifiedBy?: string
  verifiedAt?: string
  sourceNote?: string
}

export interface Question {
  id: string
  examId: string
  documentId?: string
  questionNumber: number
  text: string
  type: QuestionType
  options: QuestionOption[]
  topics: string[]
  difficulty?: DifficultyLevel
  sourcePage: number
  verificationStatus: VerificationStatus
  hasAnswerKey: boolean
  extractionConfidence?: number
  createdAt: string
  updatedAt: string
}

export interface Exam {
  id: string
  ownerId: string
  title: string
  university: string
  subject: string
  academicYear: string
  semester: string
  examType: ExamType
  description: string
  processingStatus: ProcessingStatus
  processingError?: string
  isPublic: boolean
  isSample?: boolean
  questionCount: number
  verifiedCount: number
  documents: ExamDocument[]
  pages: ExamPage[]
  createdAt: string
  updatedAt: string
}

export type PracticeMode = 'practice' | 'exam'

export type QuestionOrder = 'original' | 'random'

export type AnswerOrder = 'original' | 'random'

export interface PracticeConfig {
  examId?: string
  title: string
  questionIds: string[]
  mode: PracticeMode
  questionOrder: QuestionOrder
  answerOrder: AnswerOrder
  timeLimitMinutes: number | null // null = unlimited
  difficultyFilter?: DifficultyLevel | 'all'
  topicFilter?: string | 'all'
}

export interface PracticeAnswerRecord {
  questionId: string
  selectedOptionIds: string[]
  textAnswer?: string
  isFlagged: boolean
  isChecked?: boolean
  isCorrect?: boolean | null // null if question has no verified answer key
  timeSpentSeconds: number
}

export interface PracticeSession {
  id: string
  userId: string
  examId?: string
  title: string
  mode: PracticeMode
  config: PracticeConfig
  questionIds: string[]
  optionOrderMap: Record<string, string[]>
  answers: Record<string, PracticeAnswerRecord>
  currentIndex: number
  status: 'in_progress' | 'completed'
  startedAt: string
  completedAt?: string
  elapsedSeconds: number
  remainingSeconds?: number | null
  scoreCorrect: number
  scoreIncorrect: number
  scoreUnanswered: number
  scoreUngraded: number
  accuracyPercent: number
}

export interface MistakeEntry {
  id: string
  userId: string
  questionId: string
  examId: string
  subject: string
  topics: string[]
  lastSelectedOptionIds: string[]
  incorrectCount: number
  mastered: boolean
  masteredAt?: string
  personalNote: string
  lastAttemptAt: string
}

export interface StudyDayActivity {
  date: string // YYYY-MM-DD
  label: string // Mon, Tue, ...
  questionsAnswered: number
  sessionsCompleted: number
  minutesStudied: number
}

export interface AppNotification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning'
  read: boolean
  createdAt: string
}

export interface ModerationReport {
  id: string
  examId: string
  questionId?: string
  reason: string
  status: 'open' | 'resolved' | 'dismissed'
  reportedBy: string
  createdAt: string
}
