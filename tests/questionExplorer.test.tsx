import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { ExamStoreProvider } from '@/app/providers/ExamStoreProvider'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { QuestionExplorerPage } from '@/features/question-explorer/QuestionExplorerPage'
import { createSampleDataset } from '@/services/sampleData'

function renderExplorer() {
  const sample = createSampleDataset('test')
  return render(
    <MemoryRouter initialEntries={['/explorer']}>
      <ThemeProvider>
        <ExamStoreProvider datasetOverride={sample}>
          <QuestionExplorerPage />
        </ExamStoreProvider>
      </ThemeProvider>
    </MemoryRouter>,
  )
}

describe('Question Explorer', () => {
  it('displays all sample questions, switches between Review Mode and Question-Only Mode, and updates Practice Selected count', async () => {
    const user = userEvent.setup()
    renderExplorer()

    expect(screen.getByRole('heading', { name: 'Question Explorer' })).toBeInTheDocument()
    // Review Mode shows verified answer explanations by default
    expect(screen.getAllByText(/Verified Answer Key/i).length).toBeGreaterThan(0)

    // Switch to Question-Only Mode — hides verified answer key boxes
    await user.click(screen.getByRole('button', { name: /Question-Only Mode/i }))
    expect(screen.queryByText(/Verified Answer Key/i)).not.toBeInTheDocument()

    // Select first two questions via checkboxes and confirm floating bar updates
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes.length).toBeGreaterThanOrEqual(2)
    await user.click(checkboxes[0])
    await user.click(checkboxes[1])

    expect(screen.getByRole('button', { name: /Practice Selected \(2\)/i })).toBeInTheDocument()
  })
})
