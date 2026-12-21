import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { analyticsAPI } from '../services/api'
import toast from 'react-hot-toast'
import jsPDF from 'jspdf'
import {
  RiArrowLeftLine,
  RiDownloadLine,
  RiTrophyLine,
  RiThumbUpLine,
  RiThumbDownLine,
  RiLightbulbLine,
  RiCheckLine,
  RiTimeLine,
  RiCalendarLine,
  RiBarChartLine,
  RiBriefcaseLine,
} from 'react-icons/ri'

const getScoreColor = (score) => {
  if (score >= 80) return '#22c55e'
  if (score >= 60) return '#3b82f6'
  if (score >= 40) return '#f59e0b'
  return '#ef4444'
}

const getScoreLabel = (score) => {
  if (score >= 90) return 'Excellent'
  if (score >= 70) return 'Good'
  if (score >= 50) return 'Average'
  return 'Needs Work'
}

const ScoreRing = ({ score, size = 100 }) => {
  const radius = size / 2 - 10
  const circumference = 2 * Math.PI * radius
  const dash = (score / 100) * circumference
  const color = getScoreColor(score)
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e5e7eb" strokeWidth="8" />
      <circle
        cx={size / 2} cy={size / 2} r={radius} fill="none"
        stroke={color} strokeWidth="8" strokeLinecap="round"
        strokeDasharray={`${dash} ${circumference}`}
        style={{ transition: 'stroke-dasharray 1.2s ease' }}
      />
    </svg>
  )
}

export default function SessionReportPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [reportData, setReportData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expandedQa, setExpandedQa] = useState(null)

  useEffect(() => {
    analyticsAPI.getSessionReport(sessionId)
      .then(res => setReportData(res.data))
      .catch(() => {
        toast.error('Failed to load session report')
        navigate('/analytics')
      })
      .finally(() => setLoading(false))
  }, [sessionId, navigate])

  const downloadReport = () => {
    if (!reportData) return
    const doc = new jsPDF()
    let y = 20
    const session = reportData.session

    doc.setFontSize(20)
    doc.setFont('helvetica', 'bold')
    doc.text('Interview Session Report', 20, y); y += 10

    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, y); y += 8
    doc.text(`Role: ${session.job_role}`, 20, y); y += 6
    doc.text(`Type: ${session.interview_type} | Difficulty: ${session.difficulty}`, 20, y); y += 6
    doc.text(`Overall Score: ${session.overall_score}/100 — ${getScoreLabel(session.overall_score)}`, 20, y); y += 12

    doc.setFont('helvetica', 'bold')
    doc.text('Question-by-Question Breakdown:', 20, y); y += 8

    reportData.qa_pairs.forEach((qa, i) => {
      if (y > 260) { doc.addPage(); y = 20 }
      doc.setFont('helvetica', 'bold')
      const qLines = doc.splitTextToSize(`Q${i + 1}: ${qa.question_text}`, 170)
      doc.text(qLines, 20, y); y += qLines.length * 6 + 2
      doc.setFont('helvetica', 'normal')
      if (qa.ai_score != null) {
        doc.text(`Score: ${qa.ai_score}/100`, 20, y); y += 6
      }
      if (qa.ai_feedback) {
        const fLines = doc.splitTextToSize(`Feedback: ${qa.ai_feedback}`, 170)
        doc.text(fLines, 20, y); y += fLines.length * 5 + 4
      }
      y += 3
    })

    doc.save(`session-${sessionId}-report.pdf`)
    toast.success('Report downloaded!')
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="card h-40 skeleton" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => <div key={i} className="card h-24 skeleton" />)}
        </div>
        {[...Array(3)].map((_, i) => <div key={i} className="card h-32 skeleton" />)}
      </div>
    )
  }

  if (!reportData) return null

  const { session, qa_pairs, category_performance } = reportData
  const answeredQas = qa_pairs.filter(qa => qa.user_answer)

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      {/* Back nav + header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors text-sm font-medium"
        >
          <RiArrowLeftLine size={16} />
          Back
        </button>
        <button onClick={downloadReport} className="btn-secondary flex items-center gap-2 text-sm py-2">
          <RiDownloadLine size={16} />
          Download PDF
        </button>
      </div>

      {/* Session overview card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="card"
      >
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          {/* Score ring */}
          <div className="relative flex-shrink-0">
            <ScoreRing score={session.overall_score || 0} size={110} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-black" style={{ color: getScoreColor(session.overall_score) }}>
                {Math.round(session.overall_score || 0)}
              </span>
              <span className="text-xs text-gray-400">/100</span>
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="badge px-3 py-1 text-white text-sm font-semibold rounded-xl"
                style={{ backgroundColor: getScoreColor(session.overall_score) }}
              >
                {getScoreLabel(session.overall_score || 0)}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-1">
              {session.job_role}
            </h1>
            <div className="flex flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1">
                <RiBriefcaseLine size={14} />
                {session.interview_type} · {session.difficulty}
              </span>
              <span className="flex items-center gap-1">
                <RiCheckLine size={14} />
                {answeredQas.length}/{qa_pairs.length} answered
              </span>
              {session.started_at && (
                <span className="flex items-center gap-1">
                  <RiCalendarLine size={14} />
                  {new Date(session.started_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Category performance */}
      {Object.keys(category_performance).length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card"
        >
          <h2 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <RiBarChartLine size={18} className="text-primary-600" />
            Category Performance
          </h2>
          <div className="space-y-3">
            {Object.entries(category_performance).map(([cat, score], i) => (
              <div key={cat}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-700 dark:text-gray-300 font-medium">{cat}</span>
                  <span className="font-bold" style={{ color: getScoreColor(score) }}>{score}%</span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${score}%` }}
                    transition={{ duration: 0.8, delay: i * 0.1 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: getScoreColor(score) }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Q&A Pairs */}
      <div>
        <h2 className="font-bold text-gray-900 dark:text-white mb-4 text-lg">
          Question-by-Question Review
        </h2>
        <div className="space-y-4">
          {qa_pairs.map((qa, i) => (
            <motion.div
              key={qa.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden"
            >
              {/* Question header */}
              <button
                onClick={() => setExpandedQa(expandedQa === qa.id ? null : qa.id)}
                className="w-full text-left p-5 flex items-start justify-between gap-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-primary-600 dark:text-primary-400 font-semibold uppercase tracking-wide mb-1">
                    Q{i + 1} · {qa.question_category}
                  </p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white leading-snug">
                    {qa.question_text}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  {qa.ai_score != null ? (
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm"
                      style={{ backgroundColor: getScoreColor(qa.ai_score) }}
                    >
                      {Math.round(qa.ai_score)}
                    </div>
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 text-xs">
                      N/A
                    </div>
                  )}
                  <span className="text-gray-400 text-sm">{expandedQa === qa.id ? '▲' : '▼'}</span>
                </div>
              </button>

              {/* Expanded detail */}
              {expandedQa === qa.id && (
                <div className="border-t border-gray-100 dark:border-gray-800 p-5 space-y-4">
                  {/* User's answer */}
                  {qa.user_answer ? (
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">Your Answer</h4>
                      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed bg-gray-50 dark:bg-gray-800 p-3 rounded-xl">
                        {qa.user_answer}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400 italic">Question was skipped</p>
                  )}

                  {qa.ai_feedback && (
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">AI Feedback</h4>
                      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{qa.ai_feedback}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {qa.ai_strengths?.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                          <RiThumbUpLine size={12} /> Strengths
                        </h4>
                        <ul className="space-y-1">
                          {qa.ai_strengths.map((s, j) => (
                            <li key={j} className="text-xs text-gray-600 dark:text-gray-400 flex items-start gap-1.5">
                              <RiCheckLine className="text-emerald-500 flex-shrink-0 mt-0.5" size={11} />
                              {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {qa.ai_weaknesses?.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-red-500 dark:text-red-400 uppercase tracking-wide mb-2 flex items-center gap-1">
                          <RiThumbDownLine size={12} /> Weaknesses
                        </h4>
                        <ul className="space-y-1">
                          {qa.ai_weaknesses.map((w, j) => (
                            <li key={j} className="text-xs text-gray-600 dark:text-gray-400 flex items-start gap-1.5">
                              <span className="text-red-400 flex-shrink-0">•</span>
                              {w}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {qa.ai_improved_answer && (
                    <div className="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-xl border border-primary-100 dark:border-primary-800/50">
                      <h4 className="text-xs font-semibold text-primary-700 dark:text-primary-400 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                        <RiLightbulbLine size={12} /> Model Answer
                      </h4>
                      <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                        {qa.ai_improved_answer}
                      </p>
                    </div>
                  )}

                  {qa.time_taken_seconds > 0 && (
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <RiTimeLine size={11} />
                      Time taken: {Math.floor(qa.time_taken_seconds / 60)}m {qa.time_taken_seconds % 60}s
                    </p>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Bottom CTA */}
      <div className="flex gap-3 justify-center pt-2">
        <Link to="/interview" className="btn-primary flex items-center gap-2">
          <RiTrophyLine size={16} />
          Practice Again
        </Link>
        <Link to="/analytics" className="btn-secondary flex items-center gap-2">
          <RiBarChartLine size={16} />
          All Analytics
        </Link>
      </div>
    </div>
  )
}
