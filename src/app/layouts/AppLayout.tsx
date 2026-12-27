import {
  LogIn,
  LogOut,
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
import { Button } from '@/components/ui/Button'
import { AuthModal } from '@/features/auth/AuthModal'
import { cn } from '@/lib/utils'

export function AppLayout() {
  const { user, signOut, mistakes, authModalOpen, openAuthModal, closeAuthModal } = useExamStore()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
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
      {/* Desktop Floating Vibrant Purple Pill Sidebar with Concave Cutout Active Tab */}
      <div className="hidden lg:block print:hidden shrink-0 pl-4 py-4">
        <aside
          aria-label="Main navigation"
          className="sticky top-4 h-[calc(100vh-2rem)] w-[76px] rounded-[34px] bg-[var(--nav-bg)] text-white flex flex-col items-center py-5 shadow-[var(--shadow-float)] z-30"
        >
          {/* Top Brand Emblem */}
          <Link
            to="/"
            title="examIT1"
            className="h-11 w-11 rounded-full bg-[#0C0A14] border-2 border-white/25 p-1 flex items-center justify-center overflow-hidden shadow-sm hover:scale-105 transition-transform duration-200 shrink-0"
          >
            <img
              src="/logo.jpg?v=2"
              alt="examIT1 logo"
              className="h-full w-full object-contain rounded-full"
            />
          </Link>

          {/* Vertical Icon Navigation */}
          <nav className="flex-1 w-full flex flex-col justify-center gap-2.5 my-4">
            {MAIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={item.label}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center justify-center h-13 transition-all duration-200',
                      isActive
                        ? 'sidebar-cutout-active ml-3.5 pr-3.5'
                        : 'mx-3 rounded-full text-white/80 hover:text-white hover:bg-white/15',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={cn(
                          'h-5.5 w-5.5 shrink-0 transition-transform duration-200',
                          isActive ? 'scale-105' : 'group-hover:scale-105',
                        )}
                      />
                      {item.to === '/mistakes' && activeMistakeCount > 0 ? (
                        <span
                          className={cn(
                            'absolute top-2.5 right-3 h-2 w-2 rounded-full',
                            isActive ? 'bg-[var(--danger)]' : 'bg-white',
                          )}
                        />
                      ) : null}
                      {/* Hover tooltip pill */}
                      <span className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all duration-150 absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[var(--panel)] text-[var(--fg)] border border-[var(--border)] px-3 py-1.5 text-xs font-semibold shadow-md z-50">
                        {item.label}
                        {item.to === '/mistakes' && activeMistakeCount > 0
                          ? ` (${activeMistakeCount})`
                          : ''}
                      </span>
                    </>
                  )}
                </NavLink>
              )
            })}
          </nav>

          {/* Bottom Auth / Exit Action */}
          <div className="shrink-0 pt-2">
            {user ? (
              <button
                type="button"
                onClick={signOut}
                title={`Sign out (${user.fullName})`}
                aria-label="Sign out"
                className="group relative h-11 w-11 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <LogOut className="h-5 w-5" />
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[var(--panel)] text-[var(--fg)] border border-[var(--border)] px-3 py-1.5 text-xs font-semibold shadow-md z-50">
                  Sign Out
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                title="Sign In"
                aria-label="Sign In"
                className="group relative h-11 w-11 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <LogIn className="h-5 w-5" />
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-[calc(100%+14px)] top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[var(--panel)] text-[var(--fg)] border border-[var(--border)] px-3 py-1.5 text-xs font-semibold shadow-md z-50">
                  Sign In
                </span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Header */}
      <header className="lg:hidden print:hidden sticky top-0 z-30 h-15 bg-[var(--nav-bg)] text-white px-4 flex items-center justify-between shadow-[var(--shadow-soft)]">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-full bg-[#0C0A14] border border-white/25 p-1 flex items-center justify-center overflow-hidden">
            <img
              src="/logo.jpg?v=2"
              alt="examIT1 logo"
              className="h-full w-full object-contain rounded-full"
            />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-white">
            examIT1
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {/* Segmented Sun/Moon Pill Toggle */}
          <div className="inline-flex items-center p-0.5 rounded-full bg-black/20 border border-white/15">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-label="Dark mode"
              className={cn(
                'h-7 w-7 rounded-full flex items-center justify-center transition-colors cursor-pointer',
                theme === 'dark' ? 'bg-[var(--bg)] text-[var(--nav-active-fg)]' : 'text-white/80',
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
                theme === 'light' ? 'bg-[var(--bg)] text-[var(--nav-active-fg)]' : 'text-white/80',
              )}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Open navigation menu"
            className="h-8 w-8 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/15 cursor-pointer"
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
            className="w-72 max-w-[85vw] h-full bg-[var(--nav-bg)] text-white p-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/15">
              <span className="font-display font-bold text-base text-white">examIT1</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="h-8 w-8 rounded-full flex items-center justify-center text-white/80 hover:text-white"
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
                    end={item.to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-semibold',
                        isActive
                          ? 'bg-[var(--bg)] text-[var(--nav-active-fg)]'
                          : 'text-white/85 hover:bg-white/15',
                      )
                    }
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
            <div className="pt-3 border-t border-white/15">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    signOut()
                  }}
                  className="w-full h-10 rounded-full bg-white/15 hover:bg-white/25 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    openAuthModal()
                  }}
                  className="w-full h-10 rounded-full bg-[var(--bg)] text-[var(--nav-active-fg)] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogIn className="h-4 w-4" /> Sign In
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Top Utility Bar */}
        <header className="hidden lg:flex print:hidden items-center justify-between gap-4 h-[74px] px-8 bg-[var(--bg)]/90 backdrop-blur border-b border-[var(--border)] sticky top-0 z-20">
          <div className="flex items-center gap-5 flex-1 min-w-0">
            <Link
              to="/"
              className="font-display font-bold text-xl tracking-tight text-[var(--fg)] shrink-0"
            >
              exam<span className="text-[var(--accent)]">IT1</span>
            </Link>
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
          </div>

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
                aria-label="Dark mode"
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
                aria-label="Light mode"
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
        className="lg:hidden print:hidden fixed bottom-3 inset-x-3 z-30 h-15 rounded-full bg-[var(--nav-bg)] px-2 flex items-center justify-around shadow-[var(--shadow-float)]"
        aria-label="Mobile navigation"
      >
        {MAIN_NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-full text-[11px] font-semibold min-w-[56px] transition-all duration-200',
                  isActive
                    ? 'bg-[var(--bg)] text-[var(--nav-active-fg)]'
                    : 'text-white/80 hover:text-white',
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
