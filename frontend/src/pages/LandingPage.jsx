import React from 'react'
import { Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { RiBrainLine, RiStarLine, RiShieldCheckLine, RiGlobalLine, RiArrowRightLine, RiCheckLine, RiAwardLine } from 'react-icons/ri'
import { useAuth } from '../context/AuthContext'

const features = [
  { icon: '🤖', title: 'AI-Powered Questions', desc: 'OpenRouter generates realistic interview questions tailored to your target role and experience level.' },
  { icon: '📊', title: 'Instant AI Feedback', desc: 'Get detailed scores, strengths, weaknesses, and model answers for every response you give.' },
  { icon: '📄', title: 'Resume Analyzer', desc: 'Upload your PDF resume and get AI-powered ATS optimization and improvement suggestions.' },
  { icon: '🌐', title: 'Multilingual Support', desc: 'Practice interviews in English, Hindi, and Kannada to build confidence in your preferred language.' },
  { icon: '📈', title: 'Progress Analytics', desc: 'Track your performance over time with beautiful charts and identify areas to improve.' },
  { icon: '🎤', title: 'Speech Practice', desc: 'Use speech-to-text to answer questions naturally and text-to-speech to hear question narration.' },
]

export default function LandingPage() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 font-sans">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center">
              <RiBrainLine className="text-white text-base" />
            </div>
            <span className="font-bold text-gray-900 dark:text-white">InterviewPrep AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-primary-600 transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="btn-primary text-sm py-2">
              Get Started Free
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 text-sm font-medium px-4 py-1.5 rounded-full mb-6 border border-primary-100 dark:border-primary-800">
              <RiAwardLine size={14} />
              Aligned with UN SDG 8 — Decent Work & Economic Growth
            </div>
            
            <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 dark:text-white mb-6 leading-tight">
              Ace Your Next Interview<br />
              <span className="bg-gradient-to-r from-primary-600 to-violet-600 bg-clip-text text-transparent">
                With AI Guidance
              </span>
            </h1>
            
            <p className="text-xl text-gray-600 dark:text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
              Practice mock interviews, get AI-powered feedback, analyze your resume, and track your progress — all in one platform built to help you land your dream job.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="btn-primary flex items-center justify-center gap-2 text-base py-3 px-8">
                Start Practicing Free
                <RiArrowRightLine />
              </Link>
              <Link to="/login" className="btn-secondary flex items-center justify-center gap-2 text-base py-3 px-8">
                Sign In
              </Link>
            </div>

            <p className="mt-4 text-sm text-gray-400">No credit card required • Free to use</p>
          </motion.div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="mt-16 relative"
          >
            <div className="bg-gradient-to-b from-primary-600 to-violet-700 rounded-3xl p-8 text-left shadow-2xl shadow-primary-500/30 max-w-3xl mx-auto">
              <div className="flex items-center gap-3 mb-6">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                  <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                  <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                </div>
                <div className="flex-1 bg-white/20 rounded-lg px-3 py-1 text-white/70 text-xs">InterviewPrep AI — Mock Interview Session</div>
              </div>
              
              <div className="space-y-4">
                <div className="bg-white/10 rounded-xl p-4 border border-white/20">
                  <p className="text-white/60 text-xs mb-1 font-medium">AI INTERVIEWER</p>
                  <p className="text-white font-medium">Tell me about a challenging problem you solved at work and how you approached it.</p>
                </div>
                
                <div className="bg-white/20 rounded-xl p-4 border border-white/30">
                  <p className="text-white/60 text-xs mb-1 font-medium">YOUR ANSWER</p>
                  <p className="text-white/90 text-sm">I encountered a performance bottleneck in our payment service handling 10k+ requests/sec...</p>
                </div>
                
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-emerald-500/30 rounded-xl p-3 text-center border border-emerald-400/30">
                    <div className="text-2xl font-black text-white">87</div>
                    <div className="text-emerald-200 text-xs">Score</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3 text-center border border-white/20">
                    <div className="text-xs text-white font-medium mb-1">Strengths</div>
                    <div className="text-white/70 text-xs">Specific metrics, STAR format ✓</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3 text-center border border-white/20">
                    <div className="text-xs text-white font-medium mb-1">Improve</div>
                    <div className="text-white/70 text-xs">Add team impact details</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">Everything you need to succeed</h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-xl mx-auto">Powered by OpenRouter to give you the most realistic and helpful interview practice experience.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="card hover:shadow-md transition-shadow"
              >
                <div className="text-3xl mb-3">{f.icon}</div>
                <h3 className="font-bold text-gray-900 dark:text-white mb-2">{f.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Ready to land your dream job?</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-8">Join thousands of job seekers using InterviewPrep AI to build confidence and ace their interviews.</p>
          <Link to="/register" className="btn-primary inline-flex items-center gap-2 text-base py-3 px-8">
            Get Started for Free <RiArrowRightLine />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 dark:border-gray-800 py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center">
              <RiBrainLine className="text-white text-xs" />
            </div>
            <span className="font-bold text-sm text-gray-900 dark:text-white">InterviewPrep AI Agent</span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-500">Built for UN SDG 8 — Decent Work and Economic Growth. Powered by OpenRouter.</p>
        </div>
      </footer>
    </div>
  )
}
