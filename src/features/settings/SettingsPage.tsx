import { LogOut, Moon, RotateCcw, Sun } from 'lucide-react'
import { useState } from 'react'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { useTheme } from '@/app/providers/ThemeProvider'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { FieldLabel, Input } from '@/components/ui/Input'

export function SettingsPage() {
  const { user, updateProfile, signOut, resetProgress } = useExamStore()
  const { theme, toggleTheme } = useTheme()

  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [university, setUniversity] = useState(user?.university ?? '')
  const [saved, setSaved] = useState(false)
  const [resetDone, setResetDone] = useState(false)

  const handleSaveProfile = () => {
    updateProfile({ fullName, university })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">Settings</h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Manage your student profile, visual theme, and local study progress.
        </p>
      </div>

      {/* Profile */}
      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <div>
            <CardTitle>Student Profile</CardTitle>
            <CardDescription>Saved locally in your browser.</CardDescription>
          </div>
          {saved ? <Badge tone="success">Saved</Badge> : null}
        </CardHeader>

        {user ? (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="set-name">Full Name</FieldLabel>
                <Input
                  id="set-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="set-univ">University</FieldLabel>
                <Input
                  id="set-univ"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <Button variant="danger" size="sm" onClick={signOut}>
                <LogOut className="h-4 w-4" /> Sign Out
              </Button>
              <Button size="sm" onClick={handleSaveProfile}>
                Save Profile
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--muted)]">
            You are browsing as a guest. Sign in from the sidebar to personalize your profile.
          </p>
        )}
      </Card>

      {/* Appearance & Local Progress */}
      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <div>
            <CardTitle>Appearance & Study Data</CardTitle>
            <CardDescription>Soft UI light and dark themes designed for long study sessions.</CardDescription>
          </div>
        </CardHeader>

        <div className="soft-inset p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? (
              <Moon className="h-5 w-5 text-[var(--primary-strong)]" />
            ) : (
              <Sun className="h-5 w-5 text-[var(--warning-strong)]" />
            )}
            <div>
              <p className="text-sm font-semibold">Color Theme</p>
              <p className="text-xs text-[var(--muted)]">
                Currently using {theme === 'dark' ? 'Dark Soft UI' : 'Light Soft UI'}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={toggleTheme}>
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </Button>
        </div>

        <div className="soft-inset p-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Reset Local Study Progress</p>
            <p className="text-xs text-[var(--muted)]">
              Clears your local bookmarks, practice history, and mistake notebook (project exams stay
              intact).
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              resetProgress()
              setResetDone(true)
              window.setTimeout(() => setResetDone(false), 2000)
            }}
          >
            <RotateCcw className="h-4 w-4" /> {resetDone ? 'Cleared!' : 'Reset Progress'}
          </Button>
        </div>
      </Card>
    </div>
  )
}
