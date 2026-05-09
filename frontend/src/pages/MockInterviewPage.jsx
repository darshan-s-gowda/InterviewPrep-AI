import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { interviewAPI } from '../services/api'
import toast from 'react-hot-toast'
import {
  RiMicLine, RiMicOffLine, RiSendLine, RiCheckLine,
  RiArrowRightLine, RiArrowLeftLine, RiBrainLine,
  RiVolumeUpLine, RiTimeLine, RiStarLine, RiCloseLine,
  RiThumbUpLine, RiThumbDownLine, RiLightbulbLine, RiTrophyLine
} from 'react-icons/ri'

// Speech synthesis helper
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

export default function MockInterviewPage() {
  const { sessionId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const sessionData = location.state?.sessionData
  const config = location.state?.config || {}

  const [questions, setQuestions] = useState(sessionData?.questions || [])
  const [qaIds, setQaIds] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [evaluation, setEvaluation] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [timer, setTimer] = useState(0)
  const [sessionComplete, setSessionComplete] = useState(false)
  const [finalScore, setFinalScore] = useState(null)
  const [allEvaluations, setAllEvaluations] = useState([])

  const timerRef = useRef(null)
  const recognitionRef = useRef(null)
  const textareaRef = useRef(null)

  // Load session if navigated directly (not from InterviewPage)
  useEffect(() => {
    if (!sessionData && sessionId) {
      interviewAPI.getSession(sessionId).then(res => {
        setQuestions(res.data.qa_pairs.map(qa => ({ question: qa.question_text, category: qa.question_category, _id: qa.id })))
        setQaIds(res.data.qa_pairs.map(qa => qa.id))
      }).catch(() => navigate('/interview'))
    } else if (sessionData) {
      // Extract QA IDs from session - we need to fetch them
      interviewAPI.getSession(sessionId).then(res => {
        setQaIds(res.data.qa_pairs.map(qa => qa.id))
      })
    }
  }, [])

  // Timer
  useEffect(() => {
    timerRef.current = setInterval(() => setTimer(t => t + 1), 1000)
    return () => clearInterval(timerRef.current)
  }, [currentIndex])

  useEffect(() => {
    setTimer(0)
    setEvaluation(null)
    setAnswer('')
  }, [currentIndex])

  const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`

  // Speech recognition
  const toggleListening = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast.error('Speech recognition not supported in your browser. Try Chrome.')
      return
    }

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = langMap[config.language] || 'en-US'
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onresult = (event) => {
      let transcript = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript
      }
      setAnswer(prev => prev + transcript)
    }

    recognition.onerror = () => {
      setIsListening(false)
      toast.error('Speech recognition error. Please try again.')
    }

    recognition.onend = () => setIsListening(false)

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
    toast.success('Listening... Speak your answer')
  }, [isListening, config.language])

  const handleSubmitAnswer = async () => {
    if (!answer.trim()) {
      toast.error('Please provide an answer before submitting')
      return
    }

    setSubmitting(true)
    clearInterval(timerRef.current)

    try {
      const qId = qaIds[currentIndex]
      const response = await interviewAPI.submitAnswer({
        session_id: parseInt(sessionId),
        question_id: qId,
        answer: answer.trim(),
        time_taken_seconds: timer,
      })

      const eval_ = response.data.evaluation
      setEvaluation(eval_)
      setAllEvaluations(prev => [...prev, { ...eval_, questionIndex: currentIndex }])
      toast.success(`Evaluated! Score: ${eval_.score}/100`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Evaluation failed. Check your API key.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1)
    } else {
      handleCompleteSession()
    }
  }

  const handleCompleteSession = async () => {
    try {
      const res = await interviewAPI.completeSession(parseInt(sessionId))
      setFinalScore(res.data.overall_score)
      setSessionComplete(true)
      clearInterval(timerRef.current)
      toast.success('Interview completed! 🎉')
    } catch (err) {
      toast.error('Failed to complete session')
    }
  }

  const currentQuestion = questions[currentIndex]
  const progress = ((currentIndex + 1) / questions.length) * 100

  const getScoreColor = (score) => {
    if (score >= 90) return '#22c55e'
    if (score >= 70) return '#3b82f6'
    if (score >= 50) return '#f59e0b'
    return '#ef4444'
  }

  const getScoreLabel = (score) => {
    if (score >= 90) return 'Excellent! 🌟'
    if (score >= 70) return 'Good Job! 👍'
    if (score >= 50) return 'Keep Practicing 💪'
    return 'Needs Improvement 📚'
  }

  // Session Complete Screen
  if (sessionComplete) {
    const avgScore = allEvaluations.length > 0
      ? Math.round(allEvaluations.reduce((sum, e) => sum + e.score, 0) / allEvaluations.length)
      : finalScore || 0

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl w-full"
        >
          <div className="card text-center mb-6">
            <div className="w-24 h-24 mx-auto mb-6 relative">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                <circle
                  cx="50" cy="50" r="40" fill="none"
                  stroke={getScoreColor(avgScore)} strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${(avgScore / 100) * 251.2} 251.2`}
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className="text-2xl font-black text-gray-900 dark:text-white">{avgScore}</span>
                <span className="text-xs text-gray-500">/100</span>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 px-4 py-1.5 rounded-full text-sm font-semibold mb-3">
              <RiTrophyLine /> {getScoreLabel(avgScore)}
            </div>

            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-2">Interview Completed!</h1>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              You answered {allEvaluations.length} out of {questions.length} questions
            </p>

            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                <div className="text-2xl font-black text-gray-900 dark:text-white">{questions.length}</div>
                <div className="text-xs text-gray-500 mt-0.5">Questions</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                <div className="text-2xl font-black" style={{ color: getScoreColor(avgScore) }}>{avgScore}%</div>
                <div className="text-xs text-gray-500 mt-0.5">Avg Score</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-xl p-4">
                <div className="text-2xl font-black text-gray-900 dark:text-white">
                  {allEvaluations.filter(e => e.score >= 70).length}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">Good Answers</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => navigate('/analytics')}
                className="btn-primary flex items-center justify-center gap-2"
              >
                <RiBarChartLine size={16} />
                View Analytics
              </button>
              <button
                onClick={() => navigate('/interview')}
                className="btn-secondary flex items-center justify-center gap-2"
              >
                <RiArrowRightLine size={16} />
                New Interview
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="btn-secondary flex items-center justify-center gap-2"
              >
                Go to Dashboard
              </button>
            </div>
          </div>

          {/* Per-question breakdown */}
          {allEvaluations.length > 0 && (
            <div className="card">
              <h2 className="font-bold text-gray-900 dark:text-white mb-4">Question Breakdown</h2>
              <div className="space-y-3">
                {allEvaluations.map((e, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                      style={{ backgroundColor: getScoreColor(e.score) }}>
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700 dark:text-gray-300 truncate">
                        {questions[e.questionIndex]?.question || `Question ${i + 1}`}
                      </p>
                    </div>
                    <span className="font-bold text-sm flex-shrink-0" style={{ color: getScoreColor(e.score) }}>
                      {e.score}/100
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      {/* Top bar */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
              <RiBrainLine className="text-white text-sm" />
            </div>
            <div>
              <span className="font-bold text-gray-900 dark:text-white text-sm">Mock Interview</span>
              <span className="text-gray-400 text-xs ml-2">{config.job_role}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Timer */}
            <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-400 text-sm">
              <RiTimeLine size={16} />
              <span className="font-mono font-medium">{formatTime(timer)}</span>
            </div>

            {/* Progress */}
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs text-gray-500">{currentIndex + 1}/{questions.length}</span>
              <div className="w-24 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div className="h-full bg-primary-600 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <button
              onClick={() => navigate('/dashboard')}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <RiCloseLine size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-6 py-8 space-y-6">
        {/* Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="card"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                  {currentIndex + 1}
                </div>
                <div>
                  <span className="text-xs font-medium text-primary-600 dark:text-primary-400 uppercase tracking-wide">
                    {currentQuestion?.category || 'Interview Question'}
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 capitalize">{config.difficulty}</span>
                    <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 capitalize">{config.interview_type}</span>
                  </div>
                </div>
              </div>

              {/* TTS button */}
              <button
                onClick={() => speakText(currentQuestion?.question || '', langMap[config.language])}
                className="text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors p-2 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded-lg"
                title="Listen to question"
              >
                <RiVolumeUpLine size={18} />
              </button>
            </div>

            <p className="text-lg font-semibold text-gray-900 dark:text-white leading-relaxed">
              {currentQuestion?.question}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Answer area */}
        {!evaluation && (
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <label className="font-semibold text-gray-900 dark:text-white text-sm">Your Answer</label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400">{answer.length} chars</span>
                <button
                  onClick={toggleListening}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isListening
                      ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 animate-pulse'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 hover:text-primary-600'
                  }`}
                >
                  {isListening ? <RiMicOffLine size={14} /> : <RiMicLine size={14} />}
                  {isListening ? 'Stop' : 'Speak'}
                </button>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Type your answer here, or click 'Speak' to use voice input..."
              rows={6}
              className="input-field resize-none"
            />

            <div className="flex justify-between items-center mt-4">
              <button
                onClick={() => setAnswer('')}
                className="text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                Clear
              </button>
              <button
                onClick={handleSubmitAnswer}
                disabled={submitting || !answer.trim()}
                className="btn-primary flex items-center gap-2"
              >
                {submitting ? (
                  <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Evaluating...</>
                ) : (
                  <><RiSendLine size={16} />Submit Answer</>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Evaluation result */}
        {evaluation && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Score card */}
            <div className="card">
              <div className="flex items-center gap-6">
                <div className="relative w-20 h-20 flex-shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#e5e7eb" strokeWidth="10" />
                    <circle
                      cx="50" cy="50" r="40" fill="none"
                      stroke={getScoreColor(evaluation.score)} strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${(evaluation.score / 100) * 251.2} 251.2`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center flex-col">
                    <span className="text-xl font-black text-gray-900 dark:text-white">{Math.round(evaluation.score)}</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">{getScoreLabel(evaluation.score)}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{evaluation.feedback}</p>
                </div>
              </div>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="card bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <RiThumbUpLine className="text-emerald-600 dark:text-emerald-400" size={16} />
                  <h4 className="font-semibold text-emerald-800 dark:text-emerald-300 text-sm">Strengths</h4>
                </div>
                <ul className="space-y-2">
                  {evaluation.strengths?.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-emerald-700 dark:text-emerald-400">
                      <RiCheckLine size={14} className="mt-0.5 flex-shrink-0" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card bg-amber-50 dark:bg-amber-900/10 border-amber-100 dark:border-amber-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <RiThumbDownLine className="text-amber-600 dark:text-amber-400" size={16} />
                  <h4 className="font-semibold text-amber-800 dark:text-amber-300 text-sm">Areas to Improve</h4>
                </div>
                <ul className="space-y-2">
                  {evaluation.weaknesses?.map((w, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-400">
                      <span className="mt-0.5 flex-shrink-0">•</span>
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Model answer */}
            {evaluation.improved_answer && (
              <div className="card bg-blue-50 dark:bg-blue-900/10 border-blue-100 dark:border-blue-800/30">
                <div className="flex items-center gap-2 mb-3">
                  <RiLightbulbLine className="text-blue-600 dark:text-blue-400" size={16} />
                  <h4 className="font-semibold text-blue-800 dark:text-blue-300 text-sm">Model Answer</h4>
                </div>
                <p className="text-sm text-blue-700 dark:text-blue-300 leading-relaxed whitespace-pre-wrap">
                  {evaluation.improved_answer}
                </p>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between">
              <button
                onClick={() => { setEvaluation(null); setAnswer('') }}
                className="btn-secondary flex items-center gap-2"
              >
                <RiArrowLeftLine size={16} />
                Retry
              </button>
              <button
                onClick={handleNext}
                className="btn-primary flex items-center gap-2"
              >
                {currentIndex < questions.length - 1 ? (
                  <><RiArrowRightLine size={16} />Next Question</>
                ) : (
                  <><RiTrophyLine size={16} />Finish Interview</>
                )}
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  )
}
