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
  const { theme, setTheme } = useTheme()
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
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex flex-col lg:flex-row transition-colors duration-200">
      {/* Desktop Sidebar — Violet Noir (--nav-bg) */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-[var(--nav-bg)] border-r border-[var(--nav-border)] transition-all duration-200 z-30',
          collapsed ? 'w-[84px]' : 'w-[258px]',
        )}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 h-[74px] border-b border-[var(--nav-border)]">
          <Link to="/subjects" className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 shrink-0 rounded-full bg-[#0C0A14] border border-[var(--nav-border)] p-1 flex items-center justify-center overflow-hidden">
              <img
                src="/logo.jpg?v=2"
                alt="examIT1 logo"
                className="h-full w-full object-contain rounded-full"
              />
            </div>
            {!collapsed ? (
              <div className="truncate">
                <span className="font-display font-bold text-lg tracking-tight text-[#F6F2FF] block leading-tight">
                  exam<span className="text-[#B79CFF]">IT1</span>
                </span>
                <span className="text-[11px] text-[var(--nav-muted)] block truncate">
                  University QCM LMS
                </span>
              </div>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--nav-muted)] hover:text-[#F6F2FF] hover:bg-white/10 cursor-pointer transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1.5" aria-label="Main navigation">
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-semibold transition-all duration-200',
                    isActive
                      ? 'bg-[#B79CFF] text-[#12072E]'
                      : 'text-[var(--nav-muted)] hover:text-[#F6F2FF] hover:bg-white/8',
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
        <div className="p-3 border-t border-[var(--nav-border)]">
          {user ? (
            <Link
              to="/settings"
              className={cn(
                'flex items-center gap-2.5 p-2 rounded-full bg-white/6 border border-[var(--nav-border)] hover:border-[#B79CFF]/60 transition-colors',
                collapsed && 'justify-center p-1.5',
              )}
            >
              <div className="h-8 w-8 rounded-full bg-[#B79CFF] text-[#12072E] font-bold text-xs flex items-center justify-center shrink-0">
                {user.avatarInitials}
              </div>
              {!collapsed ? (
                <div className="min-w-0 flex-1 pr-2">
                  <p className="text-xs font-bold text-[#F6F2FF] truncate">{user.fullName}</p>
                  <p className="text-[11px] text-[var(--nav-muted)] truncate">{user.email}</p>
                </div>
              ) : null}
            </Link>
          ) : (
            <Button
              size="sm"
              className={cn('w-full bg-[#B79CFF] text-[#12072E]', collapsed && 'px-0')}
              onClick={() => openAuthModal()}
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>Sign In</span> : null}
            </Button>
          )}
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-15 bg-[var(--nav-bg)] text-[#F6F2FF] border-b border-[var(--nav-border)] px-4 flex items-center justify-between">
        <Link to="/subjects" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-full bg-[#0C0A14] border border-[var(--nav-border)] p-1 flex items-center justify-center overflow-hidden">
            <img
              src="/logo.jpg"
              alt="examIT1 logo"
              className="h-full w-full object-contain rounded-full"
            />
          </div>
          <span className="font-display font-bold text-base">
            exam<span className="text-[#B79CFF]">IT1</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {/* Segmented Sun/Moon Pill Toggle */}
          <div className="inline-flex items-center p-0.5 rounded-full bg-[#0C0A14]/60 border border-[var(--nav-border)]">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-label="Dark mode"
              className={cn(
                'h-7 w-7 rounded-full flex items-center justify-center transition-colors cursor-pointer',
                theme === 'dark' ? 'bg-[#B79CFF] text-[#12072E]' : 'text-[var(--nav-muted)]',
              )}
            >
              <Moon className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-label="Light mode"
              className={cn(
                'h-7 w-7 rounded-full flex items-center justify-center transition-colors cursor-pointer',
                theme === 'light' ? 'bg-[#B79CFF] text-[#12072E]' : 'text-[var(--nav-muted)]',
              )}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Open navigation menu"
            className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--nav-muted)] hover:text-[#F6F2FF] hover:bg-white/10 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full bg-[var(--nav-bg)] text-[#F6F2FF] p-4 flex flex-col border-r border-[var(--nav-border)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--nav-border)]">
              <span className="font-display font-bold text-base">
                exam<span className="text-[#B79CFF]">IT1</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--nav-muted)]"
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
                        'flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-semibold',
                        isActive
                          ? 'bg-[#B79CFF] text-[#12072E]'
                          : 'text-[var(--nav-muted)] hover:bg-white/10',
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
              <div className="pt-3 border-t border-[var(--nav-border)]">
                <Button
                  className="w-full bg-[#B79CFF] text-[#12072E]"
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
        {/* Desktop Top Utility Bar */}
        <header className="hidden lg:flex items-center justify-between gap-4 h-[74px] px-8 bg-[var(--bg)]/90 backdrop-blur border-b border-[var(--border)] sticky top-0 z-20">
          <form onSubmit={handleHeaderSearch} className="relative w-full max-w-md">
            <Search className="h-4 w-4 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search exams or subjects..."
              className="w-full h-11 rounded-[20px] bg-[var(--panel)] border border-[var(--border)] pl-11 pr-4 text-sm text-[var(--fg)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)] transition-colors duration-200"
            />
          </form>

          <div className="flex items-center gap-3 shrink-0">
            {/* Compact Sun/Moon Segmented Pill Toggle */}
            <div
              className="inline-flex items-center p-1 rounded-full bg-[var(--panel)] border border-[var(--border)]"
              role="group"
              aria-label="Color theme"
            >
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-label="Violet Noir dark mode"
                className={cn(
                  'h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer',
                  theme === 'dark'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--muted)] hover:text-[var(--fg)]',
                )}
              >
                <Moon className="h-3.5 w-3.5" /> Dark
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-label="Fitted Violet light mode"
                className={cn(
                  'h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer',
                  theme === 'light'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--muted)] hover:text-[var(--fg)]',
                )}
              >
                <Sun className="h-3.5 w-3.5" /> Light
              </button>
            </div>

            {user ? (
              <Link
                to="/settings"
                className="h-10 pl-1.5 pr-4 rounded-full bg-[var(--panel)] border border-[var(--border)] flex items-center gap-2 hover:border-[var(--accent)] transition-colors"
              >
                <div className="h-7 w-7 rounded-full bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-[11px] flex items-center justify-center shrink-0">
                  {user.avatarInitials}
                </div>
                <span className="text-xs font-semibold text-[var(--fg)] max-w-[130px] truncate">
                  {user.fullName}
                </span>
              </Link>
            ) : (
              <Button size="sm" onClick={() => openAuthModal()}>
                <LogIn className="h-4 w-4" /> Sign In
              </Button>
            )}
          </div>
        </header>

        <main className="flex-1 min-w-0 pb-24 lg:pb-10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Floating Bottom Navigation Pill */}
      <nav
        className="lg:hidden fixed bottom-3 inset-x-3 z-30 h-15 rounded-full bg-[var(--nav-bg)] border border-[var(--nav-border)] px-2 flex items-center justify-around shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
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
                  'flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-full text-[11px] font-semibold min-w-[56px] transition-all duration-200',
                  isActive
                    ? 'bg-[#B79CFF] text-[#12072E]'
                    : 'text-[var(--nav-muted)] hover:text-[#F6F2FF]',
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </NavLink>
          )
        })}
      </nav>

      <AuthModal open={authModalOpen} onClose={closeAuthModal} />
    </div>
  )
}
