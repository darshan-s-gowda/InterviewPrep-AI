import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import {
  RiDashboardLine, RiDashboardFill,
  RiQuestionAnswerLine, RiQuestionAnswerFill,
  RiFileTextLine, RiFileTextFill,
  RiBarChartLine, RiBarChartFill,
  RiUserLine, RiUserFill,
  RiMoonLine, RiSunLine,
  RiLogoutBoxLine, RiMenuLine, RiCloseLine,
  RiBrainLine, RiAwardLine
} from 'react-icons/ri'
import toast from 'react-hot-toast'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: RiDashboardLine, activeIcon: RiDashboardFill },
  { to: '/interview', label: 'Interview Prep', icon: RiQuestionAnswerLine, activeIcon: RiQuestionAnswerFill },
  { to: '/resume', label: 'Resume AI', icon: RiFileTextLine, activeIcon: RiFileTextFill },
  { to: '/analytics', label: 'Analytics', icon: RiBarChartLine, activeIcon: RiBarChartFill },
  { to: '/profile', label: 'Profile', icon: RiUserLine, activeIcon: RiUserFill },
]

export default function AppLayout({ children }) {
  const { user, logout, darkMode, toggleDarkMode } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully!')
    navigate('/login')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-950">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30 w-64 
        bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800
        transform transition-transform duration-300 ease-in-out flex flex-col
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100 dark:border-gray-800">
          <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/30">
            <RiBrainLine className="text-white text-lg" />
          </div>
          <div>
            <h1 className="font-bold text-gray-900 dark:text-white text-sm leading-none">InterviewPrep</h1>
            <span className="text-xs text-primary-600 dark:text-primary-400 font-medium">AI Agent</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden text-gray-400 hover:text-gray-600"
          >
            <RiCloseLine size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ to, label, icon: Icon, activeIcon: ActiveIcon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm
                transition-all duration-200
                ${isActive
                  ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200'
                }
              `}
            >
              {({ isActive }) => (
                <>
                  {isActive ? <ActiveIcon size={18} /> : <Icon size={18} />}
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* UN SDG Badge */}
        <div className="mx-3 mb-3 p-3 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-xl border border-emerald-100 dark:border-emerald-800/50">
          <div className="flex items-center gap-2">
            <RiAwardLine className="text-emerald-600 dark:text-emerald-400" size={16} />
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">UN SDG 8</span>
          </div>
          <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-0.5">Decent Work & Economic Growth</p>
        </div>

        {/* User + Controls */}
        <div className="px-3 pb-4 border-t border-gray-100 dark:border-gray-800 pt-3">
          <div className="flex items-center gap-2 px-2 py-2 mb-2">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-primary-600 rounded-full flex items-center justify-center text-white font-bold text-xs">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user?.name}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email}</p>
            </div>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={toggleDarkMode}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            >
              {darkMode ? <RiSunLine size={16} /> : <RiMoonLine size={16} />}
              <span className="text-xs">{darkMode ? 'Light' : 'Dark'}</span>
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
            >
              <RiLogoutBoxLine size={16} />
              <span className="text-xs">Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header (mobile only) */}
        <header className="lg:hidden flex items-center gap-4 px-4 py-3 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-600 dark:text-gray-400"
          >
            <RiMenuLine size={24} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
              <RiBrainLine className="text-white text-sm" />
            </div>
            <span className="font-bold text-gray-900 dark:text-white text-sm">InterviewPrep AI</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  )
}
