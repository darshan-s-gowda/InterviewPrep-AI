import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../services/api'
import toast from 'react-hot-toast'
import { RiUserLine, RiLockLine, RiSaveLine, RiShieldLine, RiGlobalLine, RiBriefcaseLine } from 'react-icons/ri'

const ROLES = ['Software Engineer', 'Data Scientist', 'Product Manager', 'Frontend Developer', 'Backend Developer', 'DevOps Engineer', 'UI/UX Designer', 'Business Analyst', 'Marketing Manager', 'Other']
const LEVELS = [
  { value: 'beginner', label: 'Beginner (0-1 years)' },
  { value: 'intermediate', label: 'Intermediate (2-5 years)' },
  { value: 'expert', label: 'Expert (5+ years)' },
]
const LANGUAGES = [
  { value: 'english', label: '🇬🇧 English' },
  { value: 'hindi', label: '🇮🇳 Hindi (हिंदी)' },
  { value: 'kannada', label: '🇮🇳 Kannada (ಕನ್ನಡ)' },
]

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    target_role: user?.target_role || '',
    experience_level: user?.experience_level || 'beginner',
    preferred_language: user?.preferred_language || 'english',
  })
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  const handleProfileSave = async (e) => {
    e.preventDefault()
    if (!profileForm.name.trim()) { toast.error('Name is required'); return }
    setSavingProfile(true)
    try {
      const res = await authAPI.updateProfile(profileForm)
      updateUser(res.data.user)
      toast.success('Profile updated successfully!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed')
    } finally {
      setSavingProfile(false)
    }
  }

  const handlePasswordSave = async (e) => {
    e.preventDefault()
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      toast.error('New passwords do not match'); return
    }
    if (passwordForm.new_password.length < 6) {
      toast.error('Password must be at least 6 characters'); return
    }
    setSavingPassword(true)
    try {
      await authAPI.changePassword({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      })
      toast.success('Password changed successfully!')
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' })
    } catch (err) {
      toast.error(err.response?.data?.error || 'Password change failed')
    } finally {
      setSavingPassword(false)
    }
  }

  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U'

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-1">Profile Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm">Manage your account and interview preferences</p>
      </div>

      {/* Avatar card */}
      <div className="card flex items-center gap-5">
        <div className="w-16 h-16 bg-gradient-to-br from-primary-400 to-primary-600 rounded-2xl flex items-center justify-center text-white font-extrabold text-xl shadow-lg shadow-primary-500/30 flex-shrink-0">
          {getInitials(user?.name)}
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">{user?.name}</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">{user?.email}</p>
          <div className="flex gap-2 mt-2">
            <span className="badge bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 px-3 py-1 capitalize">
              {user?.experience_level}
            </span>
            <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-3 py-1">
              {user?.target_role || 'No role set'}
            </span>
          </div>
        </div>
      </div>

      {/* Profile form */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
            <RiUserLine className="text-primary-600 dark:text-primary-400" size={16} />
          </div>
          <h2 className="font-bold text-gray-900 dark:text-white">Personal Information</h2>
        </div>

        <form onSubmit={handleProfileSave} className="space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input
              value={profileForm.name}
              onChange={(e) => setProfileForm(p => ({ ...p, name: e.target.value }))}
              className="input-field"
              placeholder="Your full name"
            />
          </div>

          <div>
            <label className="label flex items-center gap-1.5"><RiBriefcaseLine size={14} /> Target Job Role</label>
            <select
              value={profileForm.target_role}
              onChange={(e) => setProfileForm(p => ({ ...p, target_role: e.target.value }))}
              className="input-field"
            >
              <option value="">Select a role...</option>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Experience Level</label>
              <select
                value={profileForm.experience_level}
                onChange={(e) => setProfileForm(p => ({ ...p, experience_level: e.target.value }))}
                className="input-field"
              >
                {LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label flex items-center gap-1.5"><RiGlobalLine size={14} /> Interview Language</label>
              <select
                value={profileForm.preferred_language}
                onChange={(e) => setProfileForm(p => ({ ...p, preferred_language: e.target.value }))}
                className="input-field"
              >
                {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={savingProfile} className="btn-primary flex items-center gap-2">
              {savingProfile
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Saving...</>
                : <><RiSaveLine size={16} />Save Changes</>
              }
            </button>
          </div>
        </form>
      </motion.div>

      {/* Password form */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded-lg flex items-center justify-center">
            <RiShieldLine className="text-amber-600 dark:text-amber-400" size={16} />
          </div>
          <h2 className="font-bold text-gray-900 dark:text-white">Change Password</h2>
        </div>

        <form onSubmit={handlePasswordSave} className="space-y-4">
          <div>
            <label className="label">Current Password</label>
            <input
              type="password"
              value={passwordForm.current_password}
              onChange={(e) => setPasswordForm(p => ({ ...p, current_password: e.target.value }))}
              className="input-field"
              placeholder="Enter current password"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">New Password</label>
              <input
                type="password"
                value={passwordForm.new_password}
                onChange={(e) => setPasswordForm(p => ({ ...p, new_password: e.target.value }))}
                className="input-field"
                placeholder="Min 6 characters"
              />
            </div>
            <div>
              <label className="label">Confirm New Password</label>
              <input
                type="password"
                value={passwordForm.confirm_password}
                onChange={(e) => setPasswordForm(p => ({ ...p, confirm_password: e.target.value }))}
                className="input-field"
                placeholder="Repeat new password"
              />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button type="submit" disabled={savingPassword} className="btn-primary flex items-center gap-2">
              {savingPassword
                ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Updating...</>
                : <><RiLockLine size={16} />Update Password</>
              }
            </button>
          </div>
        </form>
      </motion.div>

      {/* Account info */}
      <div className="card bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-800">
        <h3 className="font-semibold text-gray-700 dark:text-gray-300 text-sm mb-3">Account Information</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500 dark:text-gray-400">Email</span>
            <span className="font-medium text-gray-900 dark:text-white">{user?.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500 dark:text-gray-400">Member Since</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500 dark:text-gray-400">Platform</span>
            <span className="font-medium text-gray-900 dark:text-white">InterviewPrep AI Agent</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500 dark:text-gray-400">SDG Alignment</span>
            <span className="font-medium text-emerald-600 dark:text-emerald-400">UN SDG 8 — Decent Work</span>
          </div>
        </div>
      </div>
    </div>
  )
}
