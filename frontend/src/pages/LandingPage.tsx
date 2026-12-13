import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  GitBranch, Zap, Search, Shield, ArrowRight,
  Code2, Network, MessageSquare
} from 'lucide-react'

const welcomeText = 'WELCOME TO SYNTARA'

export default function LandingPage() {
  const navigate = useNavigate()
  const [visibleLetters, setVisibleLetters] = useState(0)

  // Letter-by-letter welcome animation
  useEffect(() => {
    const delay = visibleLetters < welcomeText.length ? 110 : 2200

    const timer = window.setTimeout(() => {
      setVisibleLetters(current =>
        current < welcomeText.length ? current + 1 : 0
      )
    }, delay)

    return () => window.clearTimeout(timer)
  }, [visibleLetters])

  const features = [
    {
      icon: Network,
      title: 'Dependency Graph',
      desc: 'Interactive visualization of files, functions, classes and their relationships.',
      color: 'text-cyan-400',
    },
    {
      icon: Search,
      title: 'Function Explorer',
      desc: 'Explore callers, callees, source code and codebase relationships.',
      color: 'text-violet-400',
    },
    {
      icon: Shield,
      title: 'Change Impact Analysis',
      desc: 'Discover components affected by modifying any function.',
      color: 'text-pink-400',
    },
    {
      icon: Zap,
      title: 'Execution Flow',
      desc: 'Trace execution paths and understand program flow.',
      color: 'text-amber-400',
    },
    {
      icon: MessageSquare,
      title: 'AI Code Assistant',
      desc: 'Ask questions and get answers grounded in your parsed code graph.',
      color: 'text-blue-400',
    },
    {
      icon: GitBranch,
      title: 'Real AST Parsing',
      desc: 'Python AST-based analysis. Facts, not guesses.',
      color: 'text-emerald-400',
    },
  ]

  return (
    <div className="min-h-screen bg-[#061522] text-white overflow-hidden">

      {/* Navigation */}
      <nav className="border-b border-cyan-400/10 px-6 md:px-10 py-5 flex items-center justify-between bg-[#081a29]/90 backdrop-blur-xl">

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Code2 size={22} className="text-white" />
          </div>

          <span className="font-black text-xl tracking-wider">
            SYNTARA<span className="text-cyan-400">.</span>
          </span>
        </div>

        <div className="flex gap-3 md:gap-6 items-center">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-sm text-slate-300 hover:text-cyan-300 transition"
          >
            Dashboard
          </button>

          <button
            onClick={() => navigate('/upload')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-semibold hover:shadow-lg hover:shadow-cyan-500/30 transition"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative max-w-6xl mx-auto px-6 pt-20 md:pt-28 pb-20 text-center">

        {/* Background glow */}
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />

        {/* Animated welcome */}
        <div className="relative mb-10 min-h-10 flex items-center justify-center">
          <h2
            aria-label={welcomeText}
            className="font-bold tracking-[0.16em] text-sm md:text-xl text-cyan-300"
            style={{ textShadow: '0 0 18px rgba(34,211,238,0.65)' }}
          >
            {welcomeText.split('').map((letter, index) => (
              <span
                key={index}
                className="transition-all duration-300"
                style={{
                  opacity: index < visibleLetters ? 1 : 0,
                  display: 'inline-block',
                  transform: index < visibleLetters
                    ? 'translateY(0)'
                    : 'translateY(8px)',
                  minWidth: letter === ' ' ? '0.4em' : undefined,
                }}
              >
                {letter === ' ' ? '\u00A0' : letter}
              </span>
            ))}

            <span className="animate-pulse text-white ml-1">|</span>
          </h2>
        </div>

        {/* Status badge */}
        <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-cyan-400/25 bg-cyan-400/5 text-cyan-200 text-sm mb-8 backdrop-blur-xl">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_10px_#22d3ee]" />
          Understand your code. Before you change it.
        </div>

        {/* Main heading */}
        <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-7 leading-tight">
          Your codebase.
          <br />
          <span className="bg-gradient-to-r from-white via-cyan-200 to-cyan-400 bg-clip-text text-transparent">
            Decoded.
          </span>
        </h1>

        <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto mb-12 leading-relaxed">
          Understand your software from the inside.
          Discover functions, dependencies and relationships
          through intelligent code visualization.
        </p>

        {/* Buttons */}
        <div className="flex gap-4 justify-center flex-wrap">

          <button
            onClick={() => navigate('/upload')}
            className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl font-semibold text-lg hover:scale-105 transition shadow-lg shadow-cyan-500/20"
          >
            Upload Repository
            <ArrowRight size={20} />
          </button>

          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-3 px-8 py-4 border border-cyan-400/20 bg-white/5 backdrop-blur-xl text-white rounded-xl font-semibold text-lg hover:bg-cyan-400/10 transition"
          >
            View Projects
          </button>

        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-24">

        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold">
            Explore the intelligence behind your code
          </h2>
          <p className="text-slate-400 mt-3">
            Everything you need to understand complex codebases.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

          {features.map((feature) => (
            <div
              key={feature.title}
              className="p-7 rounded-2xl border border-cyan-400/10 bg-gradient-to-br from-[#10283a] to-[#091b2b] hover:border-cyan-400/40 hover:-translate-y-1 transition-all duration-300 group"
            >
              <feature.icon
                size={28}
                className={`${feature.color} mb-5 group-hover:scale-110 transition`}
              />

              <h3 className="font-bold text-lg text-white mb-3">
                {feature.title}
              </h3>

              <p className="text-slate-400 text-sm leading-relaxed">
                {feature.desc}
              </p>
            </div>
          ))}

        </div>
      </section>
<div className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-purple-400/30 bg-purple-400/10 text-[#A78BFA] text-sm mb-8 backdrop-blur-xl"
  style={{ textShadow: '0 0 15px rgba(167,139,250,0.65)' }}>
  <span className="w-2 h-2 rounded-full bg-[#A78BFA] animate-pulse" />
  Decode Complexity. Discover Clarity.
</div>
      {/* Footer */}
      <footer className="border-t border-cyan-400/10 py-8 text-center text-slate-500 text-sm">
        © 2026 SYNTARA. AI-Powered Code Intelligence.
      </footer>

    </div>
  )
}
