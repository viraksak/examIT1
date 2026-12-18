import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/app/layouts/AppLayout'
import { HistoryAnalyticsPage } from '@/features/analytics/HistoryAnalyticsPage'
import { ExamLibraryPage } from '@/features/exams/ExamLibraryPage'
import { MistakeNotebookPage } from '@/features/mistakes/MistakeNotebookPage'
import { PracticeSessionPage } from '@/features/practice/PracticeSessionPage'
import { PracticeSetupPage } from '@/features/practice/PracticeSetupPage'
import { QuestionExplorerPage } from '@/features/question-explorer/QuestionExplorerPage'
import { ResultsPage } from '@/features/results/ResultsPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { SubjectsPage } from '@/features/subjects/SubjectsPage'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/subjects" replace />} />
        <Route element={<AppLayout />}>
          <Route path="/subjects" element={<SubjectsPage />} />
          <Route path="/exams" element={<ExamLibraryPage />} />
          <Route path="/explorer" element={<QuestionExplorerPage />} />
          <Route path="/practice" element={<PracticeSetupPage />} />
          <Route path="/practice/session/:sessionId" element={<PracticeSessionPage />} />
          <Route path="/results/:sessionId" element={<ResultsPage />} />
          <Route path="/mistakes" element={<MistakeNotebookPage />} />
          <Route path="/history" element={<HistoryAnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/subjects" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
