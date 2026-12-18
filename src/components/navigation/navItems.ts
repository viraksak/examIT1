import {
  AlertTriangle,
  BookOpen,
  Compass,
  FolderOpen,
  History,
  PlayCircle,
  Settings,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  shortLabel: string
  icon: LucideIcon
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  { to: '/subjects', label: 'Subjects', shortLabel: 'Subjects', icon: BookOpen },
  { to: '/exams', label: 'Exams', shortLabel: 'Exams', icon: FolderOpen },
  { to: '/explorer', label: 'Question Explorer', shortLabel: 'Explorer', icon: Compass },
  { to: '/practice', label: 'Practice', shortLabel: 'Practice', icon: PlayCircle },
  { to: '/mistakes', label: 'My Mistakes', shortLabel: 'Mistakes', icon: AlertTriangle },
  { to: '/history', label: 'History', shortLabel: 'History', icon: History },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
]
