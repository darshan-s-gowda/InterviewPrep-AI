import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { resumeAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import {
  RiUploadCloud2Line, RiFileTextLine, RiDeleteBin6Line,
  RiCheckLine, RiErrorWarningLine, RiLightbulbLine, RiCodeLine,
  RiStarLine, RiTimeLine, RiBarChartLine, RiDownloadLine
} from 'react-icons/ri'
import jsPDF from 'jspdf'

const ScoreRing = ({ score, size = 80 }) => {
  const radius = (size / 2) - 8
  const circumference = 2 * Math.PI * radius
  const dash = (score / 100) * circumference
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#3b82f6' : score >= 40 ? '#f59e0b' : '#ef4444'

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e5e7eb" strokeWidth="7" />
      <circle
        cx={size / 2} cy={size / 2} r={radius} fill="none"
        stroke={color} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={`${dash} ${circumference}`}
        style={{ transition: 'stroke-dasharray 1.2s ease' }}
      />
    </svg>
  )
}

export default function ResumePage() {
  const { user } = useAuth()
  const [resumes, setResumes] = useState([])
  const [analysis, setAnalysis] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [selectedResume, setSelectedResume] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [targetRole, setTargetRole] = useState(user?.target_role || '')
  const fileInputRef = useRef()

  useEffect(() => {
    fetchResumes()
  }, [])

  const fetchResumes = async () => {
    try {
      const res = await resumeAPI.list()
      setResumes(res.data.resumes || [])
    } catch (err) {
      console.error('Failed to load resumes')
    }
  }

  const handleFileUpload = async (file) => {
    if (!file) return
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file only')
      return
    }
    if (file.size > 16 * 1024 * 1024) {
      toast.error('File too large. Max size is 16MB')
      return
    }

    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('target_role', targetRole)

    try {
      const res = await resumeAPI.upload(formData)
      setAnalysis(res.data.analysis)
      toast.success('Resume analyzed successfully! 📄')
      fetchResumes()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    handleFileUpload(file)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this resume?')) return
    try {
      await resumeAPI.delete(id)
      toast.success('Deleted!')
      setResumes(prev => prev.filter(r => r.id !== id))
      if (selectedResume?.id === id) { setSelectedResume(null); setAnalysis(null) }
    } catch {
      toast.error('Delete failed')
    }
  }

  const downloadReport = () => {
    if (!analysis) return
    const doc = new jsPDF()
    let y = 20

    doc.setFontSize(20)
    doc.setFont('helvetica', 'bold')
    doc.text('Resume Analysis Report', 20, y)
    y += 10

    doc.setFontSize(12)
    doc.setFont('helvetica', 'normal')
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, y)
    y += 15

    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.text(`Overall Score: ${analysis.overall_score}/100`, 20, y)
    y += 10

    if (analysis.summary) {
      doc.setFontSize(12)
      doc.setFont('helvetica', 'normal')
      const summaryLines = doc.splitTextToSize(analysis.summary, 170)
      doc.text(summaryLines, 20, y)
      y += summaryLines.length * 6 + 8
    }

    if (analysis.skills_found?.length) {
      doc.setFont('helvetica', 'bold')
      doc.text('Skills Found:', 20, y)
      y += 7
      doc.setFont('helvetica', 'normal')
      doc.text(analysis.skills_found.join(', '), 20, y)
      y += 10
    }

    if (analysis.suggestions?.length) {
      doc.setFont('helvetica', 'bold')
      doc.text('Improvement Suggestions:', 20, y)
      y += 7
      doc.setFont('helvetica', 'normal')
      analysis.suggestions.forEach((s, i) => {
        const lines = doc.splitTextToSize(`${i + 1}. ${s}`, 170)
        doc.text(lines, 20, y)
        y += lines.length * 6 + 2
      })
    }

    doc.save('resume-analysis-report.pdf')
    toast.success('Report downloaded!')
  }

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-emerald-600 dark:text-emerald-400'
    if (score >= 60) return 'text-blue-600 dark:text-blue-400'
    if (score >= 40) return 'text-amber-600 dark:text-amber-400'
    return 'text-red-600 dark:text-red-400'
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white mb-1">Resume AI Analyzer</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm">Upload your PDF resume for instant AI-powered analysis and ATS optimization tips</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload panel */}
        <div className="lg:col-span-1 space-y-4">
          {/* Target role */}
          <div className="card">
            <label className="label">Target Job Role (Optional)</label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Software Engineer"
              className="input-field"
            />
            <p className="text-xs text-gray-400 mt-1.5">Helps AI calculate job match score</p>
          </div>

          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`card cursor-pointer border-2 border-dashed transition-all text-center ${
              dragOver
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-900/10'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files[0])}
            />
            {uploading ? (
              <div className="py-6">
                <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                <p className="font-semibold text-gray-900 dark:text-white text-sm">Analyzing your resume...</p>
                <p className="text-xs text-gray-500 mt-1">OpenRouter is processing your PDF</p>
              </div>
            ) : (
              <div className="py-6">
                <div className="w-12 h-12 bg-primary-100 dark:bg-primary-900/30 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <RiUploadCloud2Line className="text-primary-600 dark:text-primary-400" size={24} />
                </div>
                <p className="font-semibold text-gray-900 dark:text-white text-sm mb-1">
                  {dragOver ? 'Drop to upload' : 'Upload Resume PDF'}
                </p>
                <p className="text-xs text-gray-500">Drag & drop or click to browse</p>
                <p className="text-xs text-gray-400 mt-1">PDF only · Max 16MB</p>
              </div>
            )}
          </div>

          {/* Past resumes */}
          {resumes.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-gray-900 dark:text-white text-sm mb-3">Past Uploads</h3>
              <div className="space-y-2">
                {resumes.map((r) => (
                  <div key={r.id} className="flex items-center gap-3 p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl">
                    <RiFileTextLine className="text-primary-500 flex-shrink-0" size={18} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-900 dark:text-white truncate">{r.filename}</p>
                      {r.overall_score && (
                        <p className={`text-xs font-semibold ${getScoreColor(r.overall_score)}`}>
                          Score: {r.overall_score}/100
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => handleDelete(r.id)}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <RiDeleteBin6Line size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Analysis panel */}
        <div className="lg:col-span-2">
          {!analysis ? (
            <div className="card h-full min-h-80 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <RiFileTextLine className="text-gray-400" size={28} />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2">No Resume Analyzed Yet</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs mx-auto">
                  Upload your resume PDF to get instant AI feedback, ATS optimization tips, and a detailed score.
                </p>
              </div>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Score summary */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-bold text-gray-900 dark:text-white">Analysis Results</h2>
                  <button onClick={downloadReport} className="btn-secondary flex items-center gap-2 text-sm py-2">
                    <RiDownloadLine size={14} />
                    Download PDF
                  </button>
                </div>

                <div className="flex gap-6 flex-wrap">
                  <div className="relative">
                    <ScoreRing score={analysis.overall_score || 0} size={90} />
                    <div className="absolute inset-0 flex items-center justify-center flex-col">
                      <span className={`text-xl font-black ${getScoreColor(analysis.overall_score)}`}>
                        {analysis.overall_score}
                      </span>
                      <span className="text-xs text-gray-400">/100</span>
                    </div>
                    <p className="text-xs text-center text-gray-500 mt-1">Resume Score</p>
                  </div>

                  {analysis.job_match_score && (
                    <div className="relative">
                      <ScoreRing score={analysis.job_match_score} size={90} />
                      <div className="absolute inset-0 flex items-center justify-center flex-col">
                        <span className={`text-xl font-black ${getScoreColor(analysis.job_match_score)}`}>
                          {analysis.job_match_score}
                        </span>
                        <span className="text-xs text-gray-400">/100</span>
                      </div>
                      <p className="text-xs text-center text-gray-500 mt-1">Job Match</p>
                    </div>
                  )}

                  <div className="flex-1">
                    <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{analysis.summary}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {analysis.experience_years > 0 && (
                        <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-3 py-1">
                          ~{analysis.experience_years} years exp.
                        </span>
                      )}
                      {analysis.education_level && (
                        <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-3 py-1">
                          {analysis.education_level}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Skills */}
              {analysis.skills_found?.length > 0 && (
                <div className="card">
                  <div className="flex items-center gap-2 mb-3">
                    <RiCodeLine className="text-primary-500" size={16} />
                    <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Skills Found ({analysis.skills_found.length})</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {analysis.skills_found.map((skill, i) => (
                      <span key={i} className="badge bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 px-3 py-1">
                        {skill}
                      </span>
                    ))}
                  </div>
                  {analysis.missing_skills?.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                      <p className="text-xs text-gray-500 mb-2">Missing skills for {targetRole || 'this role'}:</p>
                      <div className="flex flex-wrap gap-2">
                        {analysis.missing_skills.map((skill, i) => (
                          <span key={i} className="badge bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-3 py-1">
                            + {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Suggestions */}
              {analysis.suggestions?.length > 0 && (
                <div className="card">
                  <div className="flex items-center gap-2 mb-3">
                    <RiLightbulbLine className="text-amber-500" size={16} />
                    <h3 className="font-semibold text-gray-900 dark:text-white text-sm">Improvement Suggestions</h3>
                  </div>
                  <div className="space-y-3">
                    {analysis.suggestions.map((s, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <div className="w-6 h-6 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-amber-600 dark:text-amber-400 text-xs font-bold">{i + 1}</span>
                        </div>
                        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{s}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ATS issues */}
              {analysis.ats_issues?.length > 0 && (
                <div className="card bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-800/30">
                  <div className="flex items-center gap-2 mb-3">
                    <RiErrorWarningLine className="text-red-500" size={16} />
                    <h3 className="font-semibold text-red-800 dark:text-red-300 text-sm">ATS Compatibility Issues</h3>
                  </div>
                  <ul className="space-y-2">
                    {analysis.ats_issues.map((issue, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400">
                        <span className="mt-0.5 flex-shrink-0">⚠</span>
                        {issue}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Sections */}
              <div className="grid grid-cols-2 gap-4">
                {analysis.sections_found?.length > 0 && (
                  <div className="card">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Sections Found</h4>
                    <div className="space-y-1">
                      {analysis.sections_found.map((s, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                          <RiCheckLine className="text-emerald-500" size={14} />
                          {s}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {analysis.sections_missing?.length > 0 && (
                  <div className="card bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800/30">
                    <h4 className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wide mb-2">Sections Missing</h4>
                    <div className="space-y-1">
                      {analysis.sections_missing.map((s, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400">
                          <span>+</span>
                          {s}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
