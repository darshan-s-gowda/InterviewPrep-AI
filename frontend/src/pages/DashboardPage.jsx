import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'
import { analyticsAPI, interviewAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import {
  RiPlayCircleLine, RiFileTextLine, RiBarChartLine, RiFlashlightLine,
  RiArrowRightLine, RiTrophyLine, RiCalendarLine, RiTimeLine
} from 'react-icons/ri'

const StatCard = ({ label, value, icon: Icon, color, subtitle }) => (
  <motion.div
    initial={{ opacity: 0, y: 16 }}
    animate={{ opacity: 1, y: 0 }}
    className="card"
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{label}</p>
        <p className="text-3xl font-extrabold text-gray-900 dark:text-white">{value}</p>
        {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
      <div className={`w-11 h-11 ${color} rounded-xl flex items-center justify-center`}>
        <Icon size={20} className="text-white" />
      </div>
    </div>
  </motion.div>
)

const SCORE_COLORS = { excellent: '#22c55e', good: '#3b82f6', average: '#f59e0b', poor: '#ef4444' }

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tips, setTips] = useState([])

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [dashRes, tipsRes] = await Promise.all([
          analyticsAPI.getDashboard(),
          interviewAPI.getTips()
        ])
        setData(dashRes.data)
        setTips(tipsRes.data.tips || [])
      } catch (err) {
        console.error('Dashboard fetch error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [])

  const getScoreColor = (score) => {
    if (score >= 90) return 'text-emerald-600 dark:text-emerald-400'
    if (score >= 70) return 'text-blue-600 dark:text-blue-400'
    if (score >= 50) return 'text-amber-600 dark:text-amber-400'
    return 'text-red-600 dark:text-red-400'
  }

  const getScoreLabel = (score) => {
    if (score >= 90) return 'Excellent'
    if (score >= 70) return 'Good'
    if (score >= 50) return 'Average'
    return 'Needs Work'
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-24 skeleton" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card h-64 skeleton" />
          <div className="card h-64 skeleton" />
        </div>
      </div>
    )
  }

  const summary = data?.summary || {}
  const pieData = data ? Object.entries(data.score_distribution || {}).map(([name, value]) => ({ name, value })).filter(d => d.value > 0) : []

  return (
    <div className="space-y-6 pb-8">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
            {user?.target_role ? `Preparing for ${user.target_role}` : 'Keep practicing to improve your interview skills'}
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/interview" className="btn-primary flex items-center gap-2 text-sm">
            <RiPlayCircleLine size={16} />
            Start Interview
          </Link>
          <Link to="/resume" className="btn-secondary flex items-center gap-2 text-sm">
            <RiFileTextLine size={16} />
            Upload Resume
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Sessions" value={summary.total_sessions || 0} icon={RiCalendarLine} color="bg-primary-600" />
        <StatCard label="Avg Score" value={`${summary.avg_score || 0}%`} icon={RiBarChartLine} color="bg-emerald-500"
          subtitle={summary.avg_score ? getScoreLabel(summary.avg_score) : 'No data yet'} />
        <StatCard label="Questions" value={summary.total_questions || 0} icon={RiFlashlightLine} color="bg-violet-600" subtitle="Total answered" />
        <StatCard label="Streak" value={`${summary.streak_days || 0}d`} icon={RiTrophyLine} color="bg-amber-500" subtitle="Daily practice" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance trend */}
        <div className="card lg:col-span-2">
          <h2 className="font-bold text-gray-900 dark:text-white mb-1">Performance Trend</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Your scores over recent sessions</p>
          {data?.performance_chart?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data.performance_chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: '12px' }}
                  formatter={(val) => [`${val}%`, 'Score']}
                />
                <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 4, fill: '#6366f1' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <div className="text-center">
                <p className="text-gray-400 dark:text-gray-500 text-sm mb-3">No sessions yet</p>
                <Link to="/interview" className="btn-primary text-sm py-2">Start Your First Interview</Link>
              </div>
            </div>
          )}
        </div>

        {/* Score distribution */}
        <div className="card">
          <h2 className="font-bold text-gray-900 dark:text-white mb-1">Score Distribution</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Session outcomes</p>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} paddingAngle={3}>
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={SCORE_COLORS[entry.name]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => [val, 'Sessions']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {pieData.map((entry) => (
                  <div key={entry.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: SCORE_COLORS[entry.name] }} />
                      <span className="capitalize text-gray-600 dark:text-gray-400">{entry.name}</span>
                    </div>
                    <span className="font-semibold text-gray-900 dark:text-white">{entry.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-40 flex items-center justify-center text-gray-400 text-sm">Complete sessions to see distribution</div>
          )}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent sessions */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900 dark:text-white">Recent Sessions</h2>
            <Link to="/analytics" className="text-primary-600 dark:text-primary-400 text-sm font-medium flex items-center gap-1 hover:underline">
              View all <RiArrowRightLine size={14} />
            </Link>
          </div>
          {data?.recent_sessions?.length > 0 ? (
            <div className="space-y-3">
              {data.recent_sessions.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  onClick={() => s.status === 'completed' && navigate(`/session/${s.id}`)}
                  className={`flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl transition-colors ${s.status === 'completed' ? 'cursor-pointer hover:bg-primary-50 dark:hover:bg-primary-900/20' : ''}`}
                >
                  <div className="w-9 h-9 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                    <RiFlashlightLine className="text-primary-600 dark:text-primary-400" size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white text-sm truncate">{s.job_role}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{s.interview_type} · {s.difficulty}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold text-sm ${getScoreColor(s.overall_score)}`}>
                      {s.status === 'completed' ? `${s.overall_score}%` : 'In progress'}
                    </p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${s.status === 'completed' ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'}`}>
                      {s.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-400 text-sm mb-3">No sessions yet</p>
              <Link to="/interview" className="btn-primary text-sm py-2">Start Practicing</Link>
            </div>
          )}
        </div>

        {/* AI Tips */}
        <div className="card">
          <h2 className="font-bold text-gray-900 dark:text-white mb-4">✨ Personalized AI Tips</h2>
          {tips.length > 0 ? (
            <div className="space-y-3">
              {tips.slice(0, 4).map((tip, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-6 h-6 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-primary-600 dark:text-primary-400 text-xs font-bold">{i + 1}</span>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{tip}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-400 text-sm">Complete some interviews to get personalized tips!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
