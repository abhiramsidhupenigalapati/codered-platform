import { useNavigate } from 'react-router-dom'
import { GitBranch, Zap, Search, Shield, ArrowRight, Code2, Network, MessageSquare } from 'lucide-react'

export default function LandingPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-bg text-textMain overflow-hidden">
      {/* Nav */}
      <nav className="border-b border-white/5 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <Code2 size={18} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">CODERED<span className="text-primary">'26</span></span>
        </div>
        <div className="flex gap-4">
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 text-sm text-textSecondary hover:text-textMain transition-colors"
          >
            Dashboard
          </button>
          <button
            onClick={() => navigate('/upload')}
            className="px-4 py-2 text-sm bg-primary hover:bg-secondary text-white rounded-lg transition-colors"
          >
            Get Started
          </button>
        </div>
      </nav>

      {/* Hero */}
      <div className="max-w-6xl mx-auto px-8 pt-24 pb-16 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm mb-8">
          <Zap size={14} />
          Interactive Code Intelligence Platform
        </div>
        <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6 leading-tight">
          <span className="text-gradient">Understand.</span>
          <br />
          <span className="text-gradient">Explore.</span>
          <br />
          <span className="text-gradient">Predict.</span>
        </h1>
        <p className="text-textSecondary text-xl max-w-2xl mx-auto mb-12 leading-relaxed">
          Upload any Python repository. CODERED'26 automatically maps every function, class,
          and dependency — then lets you visualize, navigate, and reason about your code with AI.
        </p>
        <div className="flex gap-4 justify-center flex-wrap">
          <button
            onClick={() => navigate('/upload')}
            className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary to-secondary text-white rounded-xl font-semibold text-lg hover:opacity-90 transition-opacity glow-primary"
          >
            Upload Repository
            <ArrowRight size={20} />
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 px-8 py-4 border border-white/10 bg-card text-textMain rounded-xl font-semibold text-lg hover:border-primary/40 transition-colors"
          >
            View Projects
          </button>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-6xl mx-auto px-8 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Network,
              title: 'Dependency Graph',
              desc: 'Interactive React Flow visualization of files, functions, classes and their relationships.',
              color: 'text-primary',
            },
            {
              icon: Search,
              title: 'Function Explorer',
              desc: 'Click any node to see its callers, callees, source code and position in the codebase.',
              color: 'text-secondary',
            },
            {
              icon: Shield,
              title: 'Change Impact Analysis',
              desc: 'Select any function and discover every component that could be affected by modifying it.',
              color: 'text-accent',
            },
            {
              icon: Zap,
              title: 'Execution Flow',
              desc: 'Trace the static call chain from any entry point to understand program flow.',
              color: 'text-success',
            },
            {
              icon: MessageSquare,
              title: 'AI Code Assistant',
              desc: 'Ask natural-language questions. Get answers grounded in the actual parsed graph.',
              color: 'text-primary',
            },
            {
              icon: GitBranch,
              title: 'Real AST Parsing',
              desc: "Python's built-in ast module. No invented dependencies. Facts, not guesses.",
              color: 'text-secondary',
            },
          ].map((f) => (
            <div
              key={f.title}
              className="p-6 rounded-xl border border-white/5 bg-card hover:border-primary/30 transition-colors group"
            >
              <f.icon size={24} className={`${f.color} mb-4`} />
              <h3 className="font-semibold text-textMain mb-2">{f.title}</h3>
              <p className="text-textSecondary text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
