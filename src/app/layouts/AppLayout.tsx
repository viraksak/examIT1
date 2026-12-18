import {
  GraduationCap,
  LogIn,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { useTheme } from '@/app/providers/ThemeProvider'
import { MAIN_NAV_ITEMS } from '@/components/navigation/navItems'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { AuthModal } from '@/features/auth/AuthModal'
import { cn } from '@/lib/utils'

export function AppLayout() {
  const { user, mistakes } = useExamStore()
  const { theme, toggleTheme } = useTheme()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [authModalOpen, setAuthModalOpen] = useState(false)

  const activeMistakeCount = mistakes.filter((m) => !m.mastered).length

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col lg:flex-row">
      {/* Desktop & Tablet Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--surface)] border-r border-[var(--border)] transition-all duration-200 z-30',
          collapsed ? 'w-[78px]' : 'w-[252px]',
        )}
      >
        <div className="flex items-center justify-between px-4 h-16 border-b border-[var(--border)]">
          <Link to="/subjects" className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 shrink-0 rounded-xl bg-[var(--primary)] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(169,154,232,0.4)]">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!collapsed ? (
              <div className="truncate">
                <span className="font-display font-bold text-base tracking-tight block leading-tight">
                  examIT1
                </span>
                <span className="text-[11px] text-[var(--muted)] block truncate">
                  University QCM Review
                </span>
              </div>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1" aria-label="Main navigation">
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--primary-soft)] text-[var(--primary-strong)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)]',
                    collapsed && 'justify-center px-0',
                  )
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!collapsed ? <span className="truncate flex-1">{item.label}</span> : null}
                {!collapsed && item.to === '/mistakes' && activeMistakeCount > 0 ? (
                  <Badge tone="danger" size="sm">
                    {activeMistakeCount}
                  </Badge>
                ) : null}
              </NavLink>
            )
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border)] space-y-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors',
              collapsed && 'justify-center px-0',
            )}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" />
            )}
            {!collapsed ? <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span> : null}
          </button>

          {user ? (
            <Link
              to="/settings"
              className={cn(
                'flex items-center gap-2.5 p-2 rounded-xl hover:bg-[var(--surface-subtle)] transition-colors',
                collapsed && 'justify-center',
              )}
            >
              <div className="h-8 w-8 rounded-xl bg-[var(--secondary-soft)] text-[#3B6B9A] dark:text-[var(--secondary)] font-semibold text-xs flex items-center justify-center shrink-0">
                {user.avatarInitials}
              </div>
              {!collapsed ? (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold truncate">{user.fullName}</p>
                  <p className="text-[11px] text-[var(--muted)] truncate">{user.email}</p>
                </div>
              ) : null}
            </Link>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setAuthModalOpen(true)}
            >
              <LogIn className="h-4 w-4" />
              {!collapsed ? <span>Sign In</span> : null}
            </Button>
          )}
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--border)] px-4 flex items-center justify-between">
        <Link to="/subjects" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-[var(--primary)] text-white flex items-center justify-center">
            <GraduationCap className="h-4.5 w-4.5" />
          </div>
          <span className="font-display font-bold text-base">examIT1</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="h-8 w-8 rounded-xl flex items-center justify-center text-[var(--muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Open navigation menu"
            className="h-8 w-8 rounded-xl flex items-center justify-center text-[var(--muted)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full bg-[var(--surface)] p-4 flex flex-col shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border)]">
              <span className="font-display font-bold text-base">Navigation</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-1 flex-1">
              {MAIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium',
                        isActive
                          ? 'bg-[var(--primary-soft)] text-[var(--primary-strong)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)]',
                      )
                    }
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
            {!user ? (
              <div className="pt-3 border-t border-[var(--border)]">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setAuthModalOpen(true)
                  }}
                >
                  <LogIn className="h-4 w-4" /> Sign In
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-8">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[var(--surface)]/95 backdrop-blur border-t border-[var(--border)] px-2 flex items-center justify-around"
        aria-label="Mobile navigation"
      >
        {MAIN_NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-medium min-w-[56px]',
                  isActive ? 'text-[var(--primary-strong)]' : 'text-[var(--muted)]',
                )
              }
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{item.shortLabel}</span>
            </NavLink>
          )
        })}
      </nav>

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  )
}
