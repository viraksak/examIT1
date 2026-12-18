import {
  LogIn,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useExamStore } from '@/app/providers/ExamStoreProvider'
import { useTheme } from '@/app/providers/ThemeProvider'
import { MAIN_NAV_ITEMS } from '@/components/navigation/navItems'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { AuthModal } from '@/features/auth/AuthModal'
import { cn } from '@/lib/utils'

export function AppLayout() {
  const { user, mistakes, authModalOpen, openAuthModal, closeAuthModal } = useExamStore()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [headerSearch, setHeaderSearch] = useState('')

  const activeMistakeCount = mistakes.filter((m) => !m.mastered).length

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = headerSearch.trim()
    navigate(q ? `/exams?q=${encodeURIComponent(q)}` : '/exams')
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col lg:flex-row">
      {/* Crisp White Floating Desktop Sidebar with Cobalt Blue Active Pills */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--surface)] border-r border-[var(--border)] transition-all duration-200 z-30',
          collapsed ? 'w-[82px]' : 'w-[256px]',
        )}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 h-[72px] border-b border-[var(--border)]">
          <Link to="/subjects" className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.jpg"
              alt="examIT1 logo"
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-[var(--primary-soft)]"
            />
            {!collapsed ? (
              <div className="truncate">
                <span className="font-display font-extrabold text-base tracking-tight text-[var(--text)] block leading-tight">
                  exam<span className="text-[var(--primary)]">IT1</span>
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
            className="h-8 w-8 rounded-xl flex items-center justify-center text-[var(--muted)] hover:text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5" aria-label="Main navigation">
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all',
                    isActive
                      ? 'bg-[var(--primary)] text-white shadow-[0_6px_16px_rgba(37,99,235,0.28)]'
                      : 'text-[var(--muted)] hover:text-[var(--primary-strong)] hover:bg-[var(--primary-soft)]/70',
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

        {/* Bottom Profile / Auth Footer */}
        <div className="p-3 border-t border-[var(--border)]">
          {user ? (
            <Link
              to="/settings"
              className={cn(
                'flex items-center gap-2.5 p-2 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--primary)]/50 transition-colors',
                collapsed && 'justify-center p-1.5',
              )}
            >
              <div className="h-8 w-8 rounded-xl bg-[var(--primary)] text-white font-bold text-xs flex items-center justify-center shrink-0">
                {user.avatarInitials}
              </div>
              {!collapsed ? (
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[var(--text)] truncate">{user.fullName}</p>
                  <p className="text-[11px] text-[var(--muted)] truncate">{user.email}</p>
                </div>
              ) : null}
            </Link>
          ) : (
            <Button
              size="sm"
              className={cn('w-full rounded-2xl', collapsed && 'px-0')}
              onClick={() => openAuthModal()}
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>Sign In</span> : null}
            </Button>
          )}
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--border)] px-4 flex items-center justify-between">
        <Link to="/subjects" className="flex items-center gap-2.5">
          <img
            src="/logo.jpg"
            alt="examIT1 logo"
            className="h-8 w-8 rounded-full object-cover ring-2 ring-[var(--primary-soft)]"
          />
          <span className="font-display font-extrabold text-base">
            exam<span className="text-[var(--primary)]">IT1</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="h-8 w-8 rounded-xl flex items-center justify-center text-[var(--muted)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Open navigation menu"
            className="h-8 w-8 rounded-xl flex items-center justify-center text-[var(--muted)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary)] cursor-pointer"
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
              <span className="font-display font-extrabold text-base">
                exam<span className="text-[var(--primary)]">IT1</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-[var(--muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-1.5 flex-1">
              {MAIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold',
                        isActive
                          ? 'bg-[var(--primary)] text-white'
                          : 'text-[var(--muted)] hover:bg-[var(--primary-soft)]',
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
                  className="w-full rounded-2xl"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    openAuthModal()
                  }}
                >
                  <LogIn className="h-4 w-4" /> Sign In
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean White Top Utility Bar (Desktop) */}
        <header className="hidden lg:flex items-center justify-between gap-4 h-[72px] px-8 bg-[var(--surface)]/85 backdrop-blur border-b border-[var(--border)] sticky top-0 z-20">
          <form onSubmit={handleHeaderSearch} className="relative w-full max-w-md">
            <Search className="h-4 w-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search exams or subjects..."
              className="w-full h-10 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] pl-10 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none focus:bg-[var(--surface)] focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary)]/15 transition-all"
            />
          </form>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="h-10 w-10 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <Link
                to="/settings"
                className="h-10 pl-1.5 pr-3.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center gap-2 hover:border-[var(--primary)] transition-colors"
              >
                <div className="h-7 w-7 rounded-full bg-[var(--primary)] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                  {user.avatarInitials}
                </div>
                <span className="text-xs font-semibold text-[var(--text)] max-w-[130px] truncate">
                  {user.fullName}
                </span>
              </Link>
            ) : (
              <Button size="sm" className="h-10 rounded-full px-5" onClick={() => openAuthModal()}>
                <LogIn className="h-4 w-4" /> Sign In
              </Button>
            )}
          </div>
        </header>

        <main className="flex-1 min-w-0 pb-20 lg:pb-10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7">
            <Outlet />
          </div>
        </main>
      </div>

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
                  'flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-semibold min-w-[56px]',
                  isActive ? 'text-[var(--primary)]' : 'text-[var(--muted)]',
                )
              }
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{item.shortLabel}</span>
            </NavLink>
          )
        })}
      </nav>

      <AuthModal open={authModalOpen} onClose={closeAuthModal} />
    </div>
  )
}
