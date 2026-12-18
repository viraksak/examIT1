import { spawn } from 'node:child_process'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

function autoSyncExamsPlugin(): Plugin {
  const examsDir = path.resolve(import.meta.dirname, 'public', 'exams')
  const syncScript = path.resolve(import.meta.dirname, 'scripts', 'sync-exams.mjs')
  let timer: ReturnType<typeof setTimeout> | null = null
  let running = false
  let pending = false

  const triggerSync = () => {
    if (running) {
      pending = true
      return
    }
    running = true
    const child = spawn(process.execPath, [syncScript], { stdio: 'inherit' })
    child.on('exit', () => {
      running = false
      if (pending) {
        pending = false
        triggerSync()
      }
    })
  }

  return {
    name: 'examit1-auto-sync-exams',
    configureServer(server) {
      server.watcher.add(examsDir)
      const onFsEvent = (filePath: string) => {
        const normalized = path.resolve(filePath)
        if (!normalized.startsWith(examsDir)) return
        if (path.basename(normalized).startsWith('.')) return
        // Ignore auto-extracted diagram PNGs inside /images/ to prevent sync loops
        if (normalized.split(path.sep).includes('images')) return
        if (timer) clearTimeout(timer)
        timer = setTimeout(() => {
          triggerSync()
        }, 250)
      }
      server.watcher.on('add', onFsEvent)
      server.watcher.on('change', onFsEvent)
      server.watcher.on('unlink', onFsEvent)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), autoSyncExamsPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
