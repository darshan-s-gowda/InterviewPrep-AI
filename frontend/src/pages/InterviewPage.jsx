import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { interviewAPI } from '../services/api'
import toast from 'react-hot-toast'
import { RiPlayCircleLine, RiCodeLine, RiTeamLine, RiBuilding2Line, RiSettingsLine } from 'react-icons/ri'
import { useAuth } from '../context/AuthContext'

const INTERVIEW_TYPES = [
  { value: 'technical', label: 'Technical', icon: RiCodeLine, color: 'from-blue-500 to-cyan-500', desc: 'Coding, algorithms, system design' },
  { value: 'behavioral', label: 'Behavioral', icon: RiTeamLine, color: 'from-violet-500 to-purple-500', desc: 'STAR format, leadership, teamwork' },
  { value: 'hr', label: 'HR Round', icon: RiBuilding2Line, color: 'from-pink-500 to-rose-500', desc: 'Culture fit, salary, career goals' },
]

const DIFFICULTIES = [
  { value: 'easy', label: 'Easy', color: 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400' },
  { value: 'medium', label: 'Medium', color: 'border-amber-400 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400' },
  { value: 'hard', label: 'Hard', color: 'border-red-400 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400' },
]

const ROLES = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Scientist', 'Machine Learning Engineer', 'DevOps Engineer', 'Product Manager', 'UI/UX Designer', 'Business Analyst', 'Marketing Manager', 'Project Manager', 'Data Analyst', 'Cloud Architect', 'Cybersecurity Engineer']

const LANGUAGES = [
  { value: 'english', label: '🇬🇧 English' },
  { value: 'hindi', label: '🇮🇳 Hindi (हिंदी)' },
  { value: 'kannada', label: '🇮🇳 Kannada (ಕನ್ನಡ)' },
]

export default function InterviewPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [config, setConfig] = useState({
    job_role: user?.target_role || 'Software Engineer',
    interview_type: 'technical',
    difficulty: 'medium',
    language: user?.preferred_language || 'english',
    num_questions: 5,
  })
  const [loading, setLoading] = useState(false)

  const handleStartInterview = async () => {
    setLoading(true)
    try {
      const response = await interviewAPI.startSession(config)
      const { session_id } = response.data
      toast.success('Interview session started! Good luck! 🍀')
      navigate(`/mock-interview/${session_id}`, { state: { sessionData: response.data, config } })
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start interview. Make sure your OpenRouter API key is set.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-1">Interview Preparation</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm">Configure your mock interview session and start practicing</p>
      </div>

      {/* Interview type selection */}
      <div className="card">
        <h2 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <RiSettingsLine size={18} /> Interview Type
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {INTERVIEW_TYPES.map(({ value, label, icon: Icon, color, desc }) => (
            <motion.button
              key={value}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setConfig(prev => ({ ...prev, interview_type: value }))}
              className={`p-4 rounded-xl border-2 text-left transition-all ${
                config.interview_type === value
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <div className={`w-10 h-10 bg-gradient-to-br ${color} rounded-xl flex items-center justify-center mb-3`}>
                <Icon className="text-white" size={20} />
              </div>
              <div className="font-semibold text-gray-900 dark:text-white text-sm">{label}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{desc}</div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Configuration */}
      <div className="card space-y-5">
        <h2 className="font-bold text-gray-900 dark:text-white">Interview Settings</h2>

        {/* Job role */}
        <div>
          <label className="label">Target Job Role</label>
          <div className="flex gap-2">
            <select
              value={ROLES.includes(config.job_role) ? config.job_role : 'Custom...'}
              onChange={(e) => {
                if (e.target.value !== 'Custom...') {
                  setConfig(prev => ({ ...prev, job_role: e.target.value }))
                }
              }}
              className="input-field flex-1"
            >
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              {!ROLES.includes(config.job_role) && (
                <option value="Custom...">Custom...</option>
              )}
            </select>
          </div>
          <input
            type="text"
            value={config.job_role}
            onChange={(e) => setConfig(prev => ({ ...prev, job_role: e.target.value }))}
            placeholder="Or type a custom role..."
            className="input-field mt-2"
          />
          <p className="text-xs text-gray-400 mt-1">Use the dropdown or type any custom job role</p>
        </div>

        {/* Difficulty */}
        <div>
          <label className="label">Difficulty Level</label>
          <div className="flex gap-3">
            {DIFFICULTIES.map(({ value, label, color }) => (
              <button
                key={value}
                onClick={() => setConfig(prev => ({ ...prev, difficulty: value }))}
                className={`flex-1 py-2.5 rounded-xl border-2 font-semibold text-sm transition-all ${
                  config.difficulty === value ? color + ' border-current' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Language */}
          <div>
            <label className="label">Question Language</label>
            <select
              value={config.language}
              onChange={(e) => setConfig(prev => ({ ...prev, language: e.target.value }))}
              className="input-field"
            >
              {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </div>

          {/* Number of questions */}
          <div>
            <label className="label">Number of Questions</label>
            <select
              value={config.num_questions}
              onChange={(e) => setConfig(prev => ({ ...prev, num_questions: parseInt(e.target.value) }))}
              className="input-field"
            >
              {[3, 5, 7, 10].map(n => <option key={n} value={n}>{n} Questions</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Summary and start */}
      <div className="card bg-gradient-to-br from-primary-50 to-violet-50 dark:from-primary-900/20 dark:to-violet-900/20 border-primary-100 dark:border-primary-800">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white mb-2">Session Summary</h2>
            <div className="flex flex-wrap gap-2">
              <span className="badge bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-400 px-3 py-1">
                {config.job_role}
              </span>
              <span className="badge bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3 py-1 border border-gray-200 dark:border-gray-700 capitalize">
                {config.interview_type}
              </span>
              <span className="badge bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3 py-1 border border-gray-200 dark:border-gray-700 capitalize">
                {config.difficulty}
              </span>
              <span className="badge bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-3 py-1 border border-gray-200 dark:border-gray-700">
                {config.num_questions} questions
              </span>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleStartInterview}
            disabled={loading}
            className="btn-primary flex items-center gap-2 whitespace-nowrap"
          >
            {loading ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Generating...</>
            ) : (
              <><RiPlayCircleLine size={18} />Start Interview</>
            )}
          </motion.button>
        </div>
      </div>
    </div>
  )
}
