import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ExamStoreProvider } from '@/app/providers/ExamStoreProvider'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { AppRouter } from '@/app/router/AppRouter'
import '@/styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <ExamStoreProvider>
        <AppRouter />
      </ExamStoreProvider>
    </ThemeProvider>
  </StrictMode>,
)
