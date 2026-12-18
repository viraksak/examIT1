import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ExamStoreProvider } from '@/app/providers/ExamStoreProvider'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { PracticeSessionPage } from '@/features/practice/PracticeSessionPage'
import { PracticeSetupPage } from '@/features/practice/PracticeSetupPage'
import { ResultsPage } from '@/features/results/ResultsPage'
import { createSampleDataset } from '@/services/sampleData'

describe('Interactive QCM Practice & Results Flow', () => {
  it('starts an Exam Mode session in one click, hides answers during exam, submits, and renders results', async () => {
    const user = userEvent.setup()
    const sample = createSampleDataset('test')

    render(
      <MemoryRouter initialEntries={['/practice']}>
        <ThemeProvider>
          <ExamStoreProvider
            datasetOverride={{
              ...sample,
              initialUser: {
                id: 'test_user',
                email: 'student@sis.hust.edu.vn',
                fullName: 'Test Student',
                role: 'student',
                avatarInitials: 'TS',
                createdAt: new Date().toISOString(),
              },
            }}
          >
            <Routes>
              <Route path="/practice" element={<PracticeSetupPage />} />
              <Route path="/practice/session/:sessionId" element={<PracticeSessionPage />} />
              <Route path="/results/:sessionId" element={<ResultsPage />} />
            </Routes>
          </ExamStoreProvider>
        </ThemeProvider>
      </MemoryRouter>,
    )

    // Switch to Exam Mode and click All Questions to start immediately
    await user.click(screen.getByText('Exam Mode'))
    await user.click(screen.getByText('All Questions'))

    // Verify we are inside Exam Mode and Check Answer button is NOT visible
    expect(screen.getByText(/exam mode/i)).toBeInTheDocument()
    expect(screen.queryByText(/Check Answer/i)).not.toBeInTheDocument()

    // Submit the exam via the Submit button & confirmation modal
    await user.click(screen.getByText(/^Submit$/))
    await user.click(screen.getByText(/Submit Now/i))

    // Results page renders with the action buttons
    expect(screen.getByText(/Review All Answers/i)).toBeInTheDocument()
    expect(screen.getByText(/Return to Dashboard/i)).toBeInTheDocument()
  })
})
