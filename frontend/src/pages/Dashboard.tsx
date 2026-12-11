import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, Code2, ArrowRight, Clock, CheckCircle2, Loader2, AlertCircle, Upload } from 'lucide-react'
import { listProjects, deleteProject, loadSampleProject, analyzeProject } from '../services/api'
import type { Project } from '../types'

function statusIcon(status: Project['analysis_status']) {
  switch (status) {
    case 'completed': return <CheckCircle2 size={14} className="text-success" />
    case 'analyzing': return <Loader2 size={14} className="text-primary animate-spin" />
    case 'failed': return <AlertCircle size={14} className="text-danger" />
    default: return <Clock size={14} className="text-textSecondary" />
  }
}

function statusLabel(status: Project['analysis_status']) {
  return { completed: 'Analyzed', analyzing: 'Analyzing…', failed: 'Failed', pending: 'Pending' }[status]
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingSample, setLoadingSample] = useState(false)

  const load = () =>
    listProjects()
      .then(setProjects)
      .finally(() => setLoading(false))

  useEffect(() => { load() }, [])

  const handleDelete = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('Delete this project?')) return
    await deleteProject(id)
    setProjects((p) => p.filter((x) => x.id !== id))
  }

  const handleSample = async () => {
    setLoadingSample(true)
    try {
      const proj = await loadSampleProject()
      await analyzeProject(proj.id)
      await load()
      navigate(`/explorer/${proj.id}`)
    } catch (e: unknown) {
      alert('Failed to load sample: ' + (e as Error).message)
    } finally {
      setLoadingSample(false)
    }
  }

  const handleOpen = (p: Project) => {
    if (p.analysis_status === 'completed') {
      navigate(`/explorer/${p.id}`)
    } else if (p.analysis_status === 'pending') {
      analyzeProject(p.id).then(() => navigate(`/explorer/${p.id}`))
    }
  }

  return (
    <div className="min-h-screen bg-bg">
      {/* Top bar */}
      <header className="border-b border-white/5 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
            <Code2 size={18} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">CODERED<span className="text-primary">'26</span></span>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleSample}
            disabled={loadingSample}
            className="flex items-center gap-2 px-4 py-2 border border-white/10 rounded-lg text-sm hover:border-primary/40 transition-colors disabled:opacity-50"
          >
            {loadingSample ? <Loader2 size={14} className="animate-spin" /> : <Code2 size={14} />}
            Try Sample Project
          </button>
          <button
            onClick={() => navigate('/upload')}
            className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-secondary text-white rounded-lg text-sm transition-colors"
          >
            <Plus size={16} />
            New Project
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-8 py-12">
        <div className="mb-10">
          <h1 className="text-3xl font-bold mb-2">Projects</h1>
          <p className="text-textSecondary">Analyzed repositories ready for exploration.</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 size={32} className="animate-spin text-primary" />
          </div>
        ) : projects.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-white/10 rounded-2xl">
            <Upload size={40} className="text-textSecondary mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No projects yet</h3>
            <p className="text-textSecondary mb-6">Upload a ZIP repository or try the built-in sample.</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => navigate('/upload')}
                className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-secondary transition-colors"
              >
                Upload Repository
              </button>
              <button
                onClick={handleSample}
                disabled={loadingSample}
                className="px-6 py-3 border border-white/10 rounded-lg hover:border-primary/40 transition-colors disabled:opacity-50"
              >
                Try Sample Project
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4">
            {projects.map((p) => (
              <div
                key={p.id}
                onClick={() => handleOpen(p)}
                className="flex items-center justify-between p-5 rounded-xl border border-white/5 bg-card hover:border-primary/30 cursor-pointer transition-all group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Code2 size={20} className="text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold group-hover:text-primary transition-colors">
                      {p.project_name}
                    </div>
                    <div className="text-sm text-textSecondary">{p.repository_name}</div>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-1.5 text-sm text-textSecondary">
                    {statusIcon(p.analysis_status)}
                    {statusLabel(p.analysis_status)}
                  </div>
                  <div className="text-xs text-textSecondary">
                    {new Date(p.created_at).toLocaleDateString()}
                  </div>
                  <button
                    onClick={(e) => handleDelete(p.id, e)}
                    className="p-2 rounded-lg hover:bg-danger/10 hover:text-danger text-textSecondary transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                  <ArrowRight size={16} className="text-textSecondary group-hover:text-primary transition-colors" />
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
