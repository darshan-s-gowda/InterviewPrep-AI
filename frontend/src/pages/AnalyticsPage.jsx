import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Cell
} from 'recharts'
import { analyticsAPI } from '../services/api'
import jsPDF from 'jspdf'
import toast from 'react-hot-toast'
import {
  RiDownloadLine, RiTrophyLine, RiFlashlightLine,
  RiBarChartLine, RiCalendarLine, RiTimeLine, RiArrowRightLine,
  RiExternalLinkLine,
} from 'react-icons/ri'

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

export default function AnalyticsPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [allSessions, setAllSessions] = useState([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    analyticsAPI.getDashboard()
      .then(res => setData(res.data))
      .catch(() => toast.error('Failed to load analytics'))
      .finally(() => setLoading(false))

    analyticsAPI.getAllSessions({ per_page: 50 })
      .then(res => setAllSessions(res.data.sessions || []))
      .catch(() => {})
      .finally(() => setSessionsLoading(false))
  }, [])

  const downloadReport = () => {
    if (!data) return
    const doc = new jsPDF()
    let y = 20

    doc.setFontSize(20)
    doc.setFont('helvetica', 'bold')
    doc.text('InterviewPrep AI — Performance Report', 20, y); y += 10

    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, y); y += 14

    const s = data.summary || {}
    doc.setFont('helvetica', 'bold')
    doc.text('Summary Statistics', 20, y); y += 8
    doc.setFont('helvetica', 'normal')
    doc.text(`Total Sessions: ${s.total_sessions || 0}`, 20, y); y += 6
    doc.text(`Completed Sessions: ${s.completed_sessions || 0}`, 20, y); y += 6
    doc.text(`Average Score: ${s.avg_score || 0}%`, 20, y); y += 6
    doc.text(`Best Score: ${s.best_score || 0}%`, 20, y); y += 6
    doc.text(`Total Questions Answered: ${s.total_questions || 0}`, 20, y); y += 6
    doc.text(`Practice Streak: ${s.streak_days || 0} days`, 20, y); y += 12

    if (data.skill_gaps?.length) {
      doc.setFont('helvetica', 'bold')
      doc.text('Skill Gap Analysis', 20, y); y += 8
      doc.setFont('helvetica', 'normal')
      data.skill_gaps.forEach(sg => {
        doc.text(`• ${sg.category}: ${sg.avg_score}% avg (${sg.attempts} attempts)`, 25, y); y += 6
      })
    }

    doc.save('interviewprep-performance-report.pdf')
    toast.success('Report downloaded!')
  }

  const getScoreColor = (score) => {
    if (score >= 90) return '#22c55e'
    if (score >= 70) return '#3b82f6'
    if (score >= 50) return '#f59e0b'
    return '#ef4444'
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="card h-24 skeleton" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => <div key={i} className="card h-56 skeleton" />)}
        </div>
      </div>
    )
  }

  const s = data?.summary || {}
  const radarData = (data?.skill_gaps || []).map(sg => ({
    subject: sg.category?.length > 12 ? sg.category.slice(0, 12) + '…' : sg.category,
    score: sg.avg_score,
    fullMark: 100
  }))

  const typeData = (data?.type_breakdown || []).map(t => ({
    name: t.type?.charAt(0).toUpperCase() + t.type?.slice(1),
    score: t.avg_score,
    count: t.count
  }))

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-1">Performance Analytics</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Track your interview preparation progress over time</p>
        </div>
        <button onClick={downloadReport} className="btn-secondary flex items-center gap-2 text-sm">
          <RiDownloadLine size={16} /> Download Report
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Sessions', value: s.total_sessions || 0, icon: RiCalendarLine, color: 'bg-primary-600' },
          { label: 'Avg Score', value: `${s.avg_score || 0}%`, icon: RiBarChartLine, color: 'bg-emerald-500' },
          { label: 'Best Score', value: `${s.best_score || 0}%`, icon: RiTrophyLine, color: 'bg-amber-500' },
          { label: 'Questions', value: s.total_questions || 0, icon: RiFlashlightLine, color: 'bg-violet-600' },
        ].map((card, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className="card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{card.label}</p>
                <p className="text-2xl font-extrabold text-gray-900 dark:text-white">{card.value}</p>
              </div>
              <div className={`w-10 h-10 ${card.color} rounded-xl flex items-center justify-center`}>
                <card.icon className="text-white" size={18} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance over time */}
        <div className="card">
          <h2 className="font-bold text-gray-900 dark:text-white mb-1">Score Trend</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Last 30 days performance</p>
          {data?.performance_chart?.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data.performance_chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: '12px' }}
                  formatter={(v) => [`${v}%`, 'Score']}
                />
                <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 4, fill: '#6366f1' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex flex-col items-center justify-center gap-3">
              <p className="text-gray-400 text-sm">No sessions completed yet</p>
              <Link to="/interview" className="btn-primary text-sm py-2 flex items-center gap-1">
                Start Practicing <RiArrowRightLine size={14} />
              </Link>
            </div>
          )}
        </div>

        {/* Interview type breakdown */}
        <div className="card">
          <h2 className="font-bold text-gray-900 dark:text-white mb-1">By Interview Type</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Average score per category</p>
          {typeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={typeData} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9ca3af' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: '12px' }}
                  formatter={(v) => [`${v}%`, 'Avg Score']}
                />
                <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                  {typeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">Complete interviews to see breakdown</div>
          )}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Skill radar */}
        <div className="card">
          <h2 className="font-bold text-gray-900 dark:text-white mb-1">Skill Radar</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Average scores by question category</p>
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#6b7280' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.25} strokeWidth={2} />
                <Tooltip formatter={(v) => [`${v}%`, 'Score']} contentStyle={{ borderRadius: '12px', border: 'none', fontSize: '12px' }} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-52 flex items-center justify-center text-gray-400 text-sm">Answer questions to see skill radar</div>
          )}
        </div>

        {/* Skill gaps table */}
        <div className="card">
          <h2 className="font-bold text-gray-900 dark:text-white mb-1">Skill Gap Analysis</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Categories needing the most improvement</p>
          {data?.skill_gaps?.length > 0 ? (
            <div className="space-y-3">
              {data.skill_gaps.map((sg, i) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-700 dark:text-gray-300 font-medium">{sg.category}</span>
                    <span className="font-bold" style={{ color: getScoreColor(sg.avg_score) }}>{sg.avg_score}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${sg.avg_score}%` }}
                      transition={{ duration: 0.8, delay: i * 0.1 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: getScoreColor(sg.avg_score) }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{sg.attempts} attempt{sg.attempts !== 1 ? 's' : ''}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-52 flex items-center justify-center text-gray-400 text-sm">No skill data yet</div>
          )}
        </div>
      </div>

      {/* Recent sessions table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-900 dark:text-white">All Sessions</h2>
          <Link to="/interview" className="btn-primary text-sm py-2 flex items-center gap-1">
            New Session <RiArrowRightLine size={14} />
          </Link>
        </div>
        {(allSessions.length > 0 || (!sessionsLoading && data?.recent_sessions?.length > 0)) ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Role</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Type</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Difficulty</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Score</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Status</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Date</th>
                  <th className="text-left py-2 px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
                {(allSessions.length > 0 ? allSessions : data?.recent_sessions || []).map(s => (
                  <tr
                    key={s.id}
                    onClick={() => s.status === 'completed' && navigate(`/session/${s.id}`)}
                    className={`border-b border-gray-50 dark:border-gray-800 transition-colors ${s.status === 'completed' ? 'cursor-pointer hover:bg-primary-50 dark:hover:bg-primary-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'}`}
                  >
                    <td className="py-3 px-3 font-medium text-gray-900 dark:text-white">{s.job_role}</td>
                    <td className="py-3 px-3 capitalize text-gray-600 dark:text-gray-400">{s.interview_type}</td>
                    <td className="py-3 px-3 capitalize">
                      <span className={`badge px-2 py-0.5 ${s.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' : s.difficulty === 'medium' ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400' : 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'}`}>
                        {s.difficulty}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold" style={{ color: getScoreColor(s.overall_score) }}>
                        {s.status === 'completed' ? `${s.overall_score}%` : '—'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`badge px-2 py-0.5 ${s.status === 'completed' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' : 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400'}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-gray-500 dark:text-gray-400">
                      {s.started_at ? new Date(s.started_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 px-3">
                      {s.status === 'completed' && (
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate(`/session/${s.id}`) }}
                          className="text-primary-600 dark:text-primary-400 hover:underline text-xs flex items-center gap-1"
                        >
                          View <RiExternalLinkLine size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-10">
            <p className="text-gray-400 text-sm mb-3">No sessions yet</p>
            <Link to="/interview" className="btn-primary text-sm py-2">Start Your First Interview</Link>
          </div>
        )}
      </div>
    </div>
  )
}
