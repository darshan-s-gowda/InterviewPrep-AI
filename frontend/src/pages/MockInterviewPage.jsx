import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { interviewAPI } from '../services/api'
import toast from 'react-hot-toast'

import {
  RiMicLine,
  RiMicOffLine,
  RiSendPlaneFill,
  RiArrowRightLine,
  RiArrowLeftLine,
  RiBrainLine,
  RiVolumeUpLine,
  RiCloseLine,
  RiThumbUpLine,
  RiThumbDownLine,
  RiLightbulbLine,
  RiTrophyLine,
  RiCheckLine,
  RiBarChartLine,
  RiTimeLine,
  RiArrowGoForwardLine,
} from 'react-icons/ri'

/* ─── Text-to-Speech ─────────────────────────────────────────────────────── */
const speakText = (text, lang = 'en-US') => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang
    utterance.rate = 0.9
    window.speechSynthesis.speak(utterance)
  }
}

const langMap = { english: 'en-US', hindi: 'hi-IN', kannada: 'kn-IN' }

/* ─── Score helpers ──────────────────────────────────────────────────────── */
const getScoreColor = (score) => {
  if (score >= 80) return '#22c55e'
  if (score >= 60) return '#3b82f6'
  if (score >= 40) return '#f59e0b'
  return '#ef4444'
}

const getScoreLabel = (score) => {
  if (score >= 90) return 'Excellent!'
  if (score >= 70) return 'Good job!'
  if (score >= 50) return 'Average'
  return 'Needs improvement'
}

/* ─── Results Screen ─────────────────────────────────────────────────────── */
function ResultsScreen({ finalScore, totalQuestions, answeredCount, evaluations, onGoToDashboard, onViewAnalytics, sessionId }) {
  const scoreColor = getScoreColor(finalScore)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-6"
    >
      <div className="max-w-2xl w-full">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center text-white text-3xl font-black mx-auto mb-4 shadow-lg"
            style={{ backgroundColor: scoreColor }}
          >
            {Math.round(finalScore)}
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-1">
            Interview Complete! 🎉
          </h1>
          <p className="text-lg font-semibold" style={{ color: scoreColor }}>
            {getScoreLabel(finalScore)}
          </p>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            {answeredCount} of {totalQuestions} questions answered · Average score: {Math.round(finalScore)}/100
          </p>
        </motion.div>

        {/* Q&A Summary */}
        <div className="space-y-3 mb-8">
          {evaluations.map((ev, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.07 }}
              className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                    Q{i + 1} · {ev.category}
                  </p>
                  <p className="text-sm font-medium text-gray-900 dark:text-white leading-snug line-clamp-2">
                    {ev.question}
                  </p>
                </div>
                {ev.score != null ? (
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                    style={{ backgroundColor: getScoreColor(ev.score) }}
                  >
                    {Math.round(ev.score)}
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 text-xs flex-shrink-0">
                    —
                  </div>
                )}
              </div>
              {ev.score != null && ev.feedback && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed line-clamp-2">
                  {ev.feedback}
                </p>
              )}
            </motion.div>
          ))}
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={onGoToDashboard}
            className="flex-1 btn-secondary flex items-center justify-center gap-2"
          >
            <RiBarChartLine size={18} />
            Go to Dashboard
          </button>
          <button
            onClick={onViewAnalytics}
            className="flex-1 btn-primary flex items-center justify-center gap-2"
          >
            <RiTrophyLine size={18} />
            View Session Report
          </button>
        </div>
      </div>
    </motion.div>
  )
}

/* ─── Main MockInterviewPage ─────────────────────────────────────────────── */
export default function MockInterviewPage() {
  const { sessionId } = useParams()

  const navigate = useNavigate()

  const [config, setConfig] = useState({})
  const [questions, setQuestions] = useState([])
  const [qaIds, setQaIds] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answer, setAnswer] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [timer, setTimer] = useState(0)

  /* Track per-question evaluations for results screen */
  const [allEvaluations, setAllEvaluations] = useState([])

  const evaluation = allEvaluations[currentIndex]?.evaluation

  /* Results screen state */
  const [showResults, setShowResults] = useState(false)
  const [finalScore, setFinalScore] = useState(0)
  const [completing, setCompleting] = useState(false)

  const timerRef = useRef(null)
  const recognitionRef = useRef(null)

  /* ── Load session ─────────────────────────────────────────────────────── */
  useEffect(() => {
    if (!sessionId) {
      navigate('/interview', { replace: true })
      return
    }
    let active = true
    interviewAPI.getSession(sessionId).then(({ data }) => {
      if (!active) return
      if (data.session.status === 'completed') {
        navigate(`/session/${sessionId}`, { replace: true })
        return
      }
      setConfig(data.session)
      const rows = data.qa_pairs.map(qa => ({
        question: qa.question_text,
        category: qa.question_category,
        score: qa.ai_score,
        feedback: qa.ai_feedback,
        evaluation: qa.ai_score == null ? null : {
          score: qa.ai_score, feedback: qa.ai_feedback,
          strengths: qa.ai_strengths, weaknesses: qa.ai_weaknesses,
          improved_answer: qa.ai_improved_answer,
        },
      }))
      setQuestions(rows)
      setQaIds(data.qa_pairs.map(qa => qa.id))
      setAllEvaluations(rows)
      const next = rows.findIndex(row => row.score == null)
      setCurrentIndex(next < 0 ? rows.length - 1 : next)
    }).catch(() => {
      if (active) navigate('/interview')
    })
    return () => {
      active = false
      recognitionRef.current?.abort()
      window.speechSynthesis?.cancel()
    }
  }, [sessionId, navigate])

  /* ── Timer per question ───────────────────────────────────────────────── */
  useEffect(() => {
    clearInterval(timerRef.current)
    timerRef.current = setInterval(() => setTimer((p) => p + 1), 1000)
    return () => clearInterval(timerRef.current)
  }, [currentIndex])

  /* ── Reset state on question change ──────────────────────────────────── */
  useEffect(() => {
    setAnswer('')
    recognitionRef.current?.abort()
    setTimer(0)
  }, [currentIndex])

  const formatTime = (s) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`

  /* ── Speech recognition ───────────────────────────────────────────────── */
  const toggleListening = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) { toast.error('Speech recognition not supported'); return }
    if (isListening) { recognitionRef.current?.stop(); setIsListening(false); return }

    const recognition = new SpeechRecognition()
    recognition.lang = langMap[config.language] || 'en-US'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.onstart = () => setIsListening(true)
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript || ''
      setAnswer((prev) => (prev ? prev + ' ' + transcript : transcript))
    }
    recognition.onerror = () => setIsListening(false)
    recognition.onend = () => setIsListening(false)
    recognitionRef.current = recognition
    recognition.start()
  }, [isListening, config.language])

  /* ── Submit answer ────────────────────────────────────────────────────── */
  const handleSubmitAnswer = async () => {
    if (!answer.trim()) { toast.error('Please enter your answer'); return }
    try {
      setSubmitting(true)
      const questionId = qaIds[currentIndex]
      const response = await interviewAPI.submitAnswer({
        session_id: parseInt(sessionId),
        question_id: questionId,
        answer: answer.trim(),
        time_taken_seconds: timer,
      })
      const ev = response.data.evaluation


      // Track evaluation for results screen
      setAllEvaluations((prev) => {
        const updated = [...prev]
        updated[currentIndex] = {
          ...updated[currentIndex],
          evaluation: ev,
          score: ev.score,
          feedback: ev.feedback,
        }
        return updated
      })

      toast.success(`Score: ${Math.round(ev.score)}/100`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to evaluate answer')
    } finally {
      setSubmitting(false)
    }
  }

  /* ── Complete the session and show results ────────────────────────────── */
  const handleFinishInterview = async () => {
    try {
      setCompleting(true)
      const res = await interviewAPI.completeSession(parseInt(sessionId))
      const score = res.data.overall_score || 0
      setFinalScore(score)
      toast.success(`Interview completed! Final score: ${Math.round(score)}/100 🎯`)
      setShowResults(true)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not save the interview. Please retry.')
    } finally {
      setCompleting(false)
    }
  }

  /* ── Navigate questions ───────────────────────────────────────────────── */
  const handleNextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1)
    } else {
      handleFinishInterview()
    }
  }

  const handlePrevQuestion = () => {
    if (currentIndex > 0) setCurrentIndex((prev) => prev - 1)
  }

  /* ── Skip question ────────────────────────────────────────────────────── */
  const handleSkipQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1)
    } else {
      handleFinishInterview()
    }
  }

  /* ── Results screen ───────────────────────────────────────────────────── */
  if (showResults) {
    return (
      <ResultsScreen
        finalScore={finalScore}
        totalQuestions={questions.length}
        answeredCount={allEvaluations.filter((e) => e.score != null).length}
        evaluations={allEvaluations}
        sessionId={sessionId}
        onGoToDashboard={() => navigate('/dashboard')}
        onViewAnalytics={() => navigate(`/session/${sessionId}`)}
      />
    )
  }

  const currentQuestion = questions[currentIndex]
  const progress = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-500">Loading interview...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      {/* HEADER */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center shadow-md shadow-primary-500/30">
              <RiBrainLine className="text-white" size={20} />
            </div>
            <div>
              <h1 className="font-bold text-gray-900 dark:text-white">Mock Interview</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">{config.job_role || 'Practice Session'}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 text-sm">
              <RiTimeLine size={16} />
              <span className="font-mono">{formatTime(timer)}</span>
            </div>
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to exit? Progress will be lost.')) {
                  navigate('/dashboard')
                }
              }}
              className="text-gray-400 hover:text-red-500 transition-colors p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <RiCloseLine size={22} />
            </button>
          </div>
        </div>
      </div>

      {/* BODY */}
      <div className="max-w-4xl mx-auto px-6 py-8">

        {/* PROGRESS */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400 mb-2">
            <span>Question {currentIndex + 1} / {questions.length}</span>
            <span className="font-medium">
              {allEvaluations.filter((e) => e.score != null).length} answered
            </span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-800 h-2 rounded-full overflow-hidden">
            <motion.div
              className="bg-primary-600 h-full rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          {/* Question dots */}
          <div className="flex gap-1.5 mt-3 flex-wrap">
            {questions.map((_, i) => (
              <div
                key={i}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  i === currentIndex
                    ? 'bg-primary-600 scale-125'
                    : allEvaluations[i]?.score != null
                    ? 'bg-emerald-500'
                    : 'bg-gray-200 dark:bg-gray-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* QUESTION CARD */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800 mb-6"
          >
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1">
                <p className="text-primary-600 dark:text-primary-400 text-xs font-semibold uppercase tracking-wide mb-2">
                  {currentQuestion.category} · {config.difficulty || 'Medium'} · {config.interview_type || 'Technical'}
                </p>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white leading-snug">
                  {currentQuestion.question}
                </h2>
              </div>
              <button
                onClick={() => speakText(currentQuestion.question, langMap[config.language])}
                className="text-gray-400 hover:text-primary-600 transition-colors p-2 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 flex-shrink-0"
                title="Read aloud"
              >
                <RiVolumeUpLine size={20} />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* ANSWER INPUT */}
        {!evaluation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-gray-900 dark:text-white">Your Answer</h3>
              <button
                onClick={toggleListening}
                className={`px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-medium transition-all ${
                  isListening
                    ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 animate-pulse'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {isListening ? <RiMicOffLine size={16} /> : <RiMicLine size={16} />}
                {isListening ? 'Stop Recording' : 'Speak Answer'}
              </button>
            </div>

            <textarea
              rows={8}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Type your answer here, or use the microphone to speak..."
              className="w-full border border-gray-200 dark:border-gray-700 rounded-xl p-4 bg-transparent text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none transition-all"
            />

            <div className="flex items-center justify-between mt-4">
              <button
                disabled={submitting || completing}
                onClick={handleSkipQuestion}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-sm flex items-center gap-1 transition-colors"
              >
                <RiArrowGoForwardLine size={16} />
                Skip question
              </button>

              <button
                onClick={handleSubmitAnswer}
                disabled={submitting || completing || !answer.trim()}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <RiSendPlaneFill size={16} />
                    Submit Answer
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {/* EVALUATION RESULT */}
        {evaluation && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-900 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-800"
          >
            {/* Score header */}
            <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100 dark:border-gray-800">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-black shadow-lg flex-shrink-0"
                style={{ backgroundColor: getScoreColor(evaluation.score) }}
              >
                {Math.round(evaluation.score)}
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                  {getScoreLabel(evaluation.score)}
                </h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">{evaluation.feedback}</p>
              </div>
            </div>

            {/* Strengths */}
            {evaluation.strengths?.length > 0 && (
              <div className="mb-5">
                <h4 className="font-semibold flex items-center gap-2 mb-3 text-emerald-600 dark:text-emerald-400">
                  <RiThumbUpLine size={16} /> Strengths
                </h4>
                <ul className="space-y-1.5">
                  {evaluation.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <RiCheckLine className="text-emerald-500 mt-0.5 flex-shrink-0" size={14} />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Weaknesses */}
            {evaluation.weaknesses?.length > 0 && (
              <div className="mb-5">
                <h4 className="font-semibold flex items-center gap-2 mb-3 text-red-500 dark:text-red-400">
                  <RiThumbDownLine size={16} /> Areas to Improve
                </h4>
                <ul className="space-y-1.5">
                  {evaluation.weaknesses.map((w, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <span className="text-red-400 mt-0.5 flex-shrink-0">•</span>
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Key points missed */}
            {evaluation.key_points_missed?.length > 0 && (
              <div className="mb-5">
                <h4 className="font-semibold flex items-center gap-2 mb-3 text-amber-600 dark:text-amber-400">
                  <RiLightbulbLine size={16} /> Key Points Missed
                </h4>
                <ul className="space-y-1.5">
                  {evaluation.key_points_missed.map((p, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                      <span className="text-amber-400 mt-0.5 flex-shrink-0">→</span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Improved Answer */}
            {evaluation.improved_answer && (
              <div className="mb-6 p-4 bg-primary-50 dark:bg-primary-900/20 rounded-xl border border-primary-100 dark:border-primary-800/50">
                <h4 className="font-semibold flex items-center gap-2 mb-2 text-primary-700 dark:text-primary-400 text-sm">
                  <RiLightbulbLine size={14} /> Model Answer
                </h4>
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                  {evaluation.improved_answer}
                </p>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex justify-between mt-2">
              <button
                onClick={handlePrevQuestion}
                disabled={currentIndex === 0}
                className="btn-secondary flex items-center gap-2 py-2.5 disabled:opacity-40"
              >
                <RiArrowLeftLine size={16} />
                Previous
              </button>

              <button
                onClick={handleNextQuestion}
                disabled={completing}
                className="btn-primary flex items-center gap-2"
              >
                {completing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Completing...
                  </>
                ) : currentIndex === questions.length - 1 ? (
                  <>
                    <RiTrophyLine size={16} />
                    Finish Interview
                  </>
                ) : (
                  <>
                    Next Question
                    <RiArrowRightLine size={16} />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
