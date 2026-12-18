import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Menu,
  Moon,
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
  const { user, exams, mistakes, authModalOpen, openAuthModal, closeAuthModal } = useExamStore()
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
      {/* Two-Tone Royal Blue Desktop Sidebar */}
      <aside className="hidden lg:flex shrink-0 sticky top-0 h-screen z-30 shadow-[4px_0_24px_rgba(35,52,120,0.12)]">
        {/* Left Slim Indigo Icon Rail */}
        <div className="w-[68px] bg-[var(--sidebar-rail)] flex flex-col items-center py-5 justify-between text-white">
          <div className="flex flex-col items-center gap-4">
            <Link
              to="/subjects"
              className="h-11 w-11 rounded-2xl bg-white p-1 flex items-center justify-center shadow-md"
              title="examIT1"
            >
              <img
                src="/logo.jpg"
                alt="examIT1 logo"
                className="h-full w-full rounded-xl object-cover"
              />
            </Link>

            <div className="flex flex-col items-center gap-2 mt-2">
              {MAIN_NAV_ITEMS.slice(0, 4).map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={item.label}
                    className={({ isActive }) =>
                      cn(
                        'h-10 w-10 rounded-xl flex items-center justify-center transition-all',
                        isActive
                          ? 'bg-white text-[var(--primary-strong)] shadow-sm'
                          : 'text-white/75 hover:text-white hover:bg-white/15',
                      )
                    }
                  >
                    <Icon className="h-5 w-5" />
                  </NavLink>
                )
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Attached Deep Royal Blue Navigation Panel */}
        {!collapsed ? (
          <div className="w-[216px] bg-[var(--sidebar-panel)] text-white flex flex-col py-5 pl-4">
            <div className="flex items-center justify-between pr-4 pb-6">
              <Link to="/subjects" className="min-w-0">
                <span className="font-display font-bold text-lg tracking-tight block leading-tight">
                  examIT1
                </span>
                <span className="text-[11px] text-white/70 block truncate">
                  Student Workspace
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse panel"
                className="h-7 w-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
              {MAIN_NAV_ITEMS.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-4 py-3 text-sm font-semibold transition-all',
                        isActive
                          ? 'bg-[var(--bg)] text-[var(--primary-strong)] rounded-l-full shadow-sm'
                          : 'text-white/80 hover:text-white hover:bg-white/10 rounded-l-full',
                      )
                    }
                  >
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    <span className="truncate flex-1">{item.label}</span>
                    {item.to === '/mistakes' && activeMistakeCount > 0 ? (
                      <Badge tone="danger" size="sm" className="mr-2">
                        {activeMistakeCount}
                      </Badge>
                    ) : null}
                  </NavLink>
                )
              })}
            </nav>
          </div>
        ) : null}
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-[var(--sidebar-panel)] text-white px-4 flex items-center justify-between shadow-sm">
        <Link to="/subjects" className="flex items-center gap-2.5">
          <img
            src="/logo.jpg"
            alt="examIT1 logo"
            className="h-8 w-8 rounded-full object-cover bg-white p-0.5"
          />
          <span className="font-display font-bold text-base">examIT1</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="h-8 w-8 rounded-xl flex items-center justify-center text-white/85 hover:bg-white/15 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Open navigation menu"
            className="h-8 w-8 rounded-xl flex items-center justify-center text-white/85 hover:bg-white/15 cursor-pointer"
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
            className="w-72 max-w-[85vw] h-full bg-[var(--sidebar-panel)] text-white p-4 flex flex-col shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/15">
              <span className="font-display font-bold text-base">examIT1</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-white/80"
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
                        'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium',
                        isActive
                          ? 'bg-white text-[var(--primary-strong)]'
                          : 'text-white/80 hover:bg-white/10',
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
              <div className="pt-3 border-t border-white/15">
                <Button
                  variant="secondary"
                  className="w-full"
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

      {/* Main Content Area with Top Header Bar */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Top Action Bar */}
        <header className="hidden lg:flex items-center justify-between gap-4 px-8 pt-5 pb-2 max-w-[1360px] w-full mx-auto">
          <form onSubmit={handleHeaderSearch} className="relative w-full max-w-sm">
            <Search className="h-4 w-4 text-[var(--muted)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search exams by title or subject..."
              className="w-full h-11 rounded-2xl bg-[var(--surface)] border border-[var(--border)] pl-10 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--muted)] shadow-[0_2px_10px_rgba(45,65,130,0.03)] focus:outline-none focus:border-[var(--primary)]"
            />
          </form>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/exams"
              className="h-11 px-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex items-center gap-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--primary)] transition-colors shadow-[0_2px_10px_rgba(45,65,130,0.03)]"
            >
              <BookOpen className="h-4 w-4 text-[var(--primary)]" />
              <span>Exams</span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--primary-soft)] text-[var(--primary-strong)] text-[11px] font-bold">
                {exams.length}
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="h-11 w-11 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--primary)] transition-colors cursor-pointer shadow-[0_2px_10px_rgba(45,65,130,0.03)]"
            >
              {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            {user ? (
              <Link
                to="/settings"
                className="h-11 pl-2 pr-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex items-center gap-2.5 hover:border-[var(--primary)] transition-colors shadow-[0_2px_10px_rgba(45,65,130,0.03)]"
              >
                <div className="h-8 w-8 rounded-xl bg-[var(--sidebar-panel)] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {user.avatarInitials}
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-bold text-[var(--text)] max-w-[140px] truncate">
                    {user.fullName}
                  </p>
                  <p className="text-[11px] text-[var(--muted)] max-w-[140px] truncate">
                    {user.email}
                  </p>
                </div>
              </Link>
            ) : (
              <Button size="md" className="h-11 rounded-2xl px-5" onClick={() => openAuthModal()}>
                <LogIn className="h-4 w-4" /> Sign In
              </Button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-w-0 pb-20 lg:pb-10">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5">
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

      <AuthModal open={authModalOpen} onClose={closeAuthModal} />
    </div>
  )
}
