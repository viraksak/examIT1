import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ExamStoreProvider } from '@/app/providers/ExamStoreProvider'
import { ThemeProvider } from '@/app/providers/ThemeProvider'
import { AppRouter } from '@/app/router/AppRouter'
import { initAnalytics } from '@/lib/analytics'
import '@/styles/index.css'

initAnalytics()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <ExamStoreProvider>
        <AppRouter />
      </ExamStoreProvider>
    </ThemeProvider>
  </StrictMode>,
)
