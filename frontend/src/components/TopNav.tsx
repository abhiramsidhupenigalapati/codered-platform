import { useState } from 'react'
import { ArrowLeft, Code2, Search, MessageSquare, Network, X } from 'lucide-react'
import type { Project, GraphData } from '../types'

interface Props {
  project: Project
  onBack: () => void
  onHighlight: (nodes: string[]) => void
  graphData: GraphData | null
  activePanel: 'node' | 'chat' | null
  setActivePanel: (p: 'node' | 'chat') => void
}

export default function TopNav({ project, onBack, onHighlight, graphData }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{ id: string; name: string; type: string; file: string }[]>([])

  const handleSearch = (q: string) => {
    setQuery(q)
    if (!q.trim() || !graphData) { setResults([]); return }
    const lower = q.toLowerCase()
    const matches = graphData.nodes
      .filter((n) => n.name.toLowerCase().includes(lower) || n.file.toLowerCase().includes(lower))
      .slice(0, 8)
      .map((n) => ({ id: n.id, name: n.name, type: n.type, file: n.file }))
    setResults(matches)
  }

  const selectResult = (id: string) => {
    onHighlight([id])
    setQuery('')
    setResults([])
  }

  return (
    <header className="border-b border-white/5 px-4 py-3 flex items-center gap-4 bg-sidebar flex-shrink-0">
      <button onClick={onBack} className="p-1.5 rounded-lg hover:bg-card text-textSecondary hover:text-textMain transition-colors">
        <ArrowLeft size={16} />
      </button>
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-md bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
          <Code2 size={13} className="text-white" />
        </div>
        <span className="font-bold text-sm tracking-tight">CODERED<span className="text-primary">'26</span></span>
      </div>
      <div className="h-4 w-px bg-white/10" />
      <div className="flex items-center gap-2">
        <Network size={14} className="text-textSecondary" />
        <span className="text-sm font-medium">{project?.project_name}</span>
        <span className="text-textSecondary text-sm">/</span>
        <span className="text-sm text-textSecondary">{project?.repository_name}</span>
      </div>

      {/* Search */}
      <div className="relative flex-1 max-w-sm ml-auto">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" />
        <input
          type="text"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="Search functions, files…"
          className="w-full pl-9 pr-8 py-2 text-sm bg-card border border-white/10 rounded-lg text-textMain placeholder-textSecondary/50 focus:outline-none focus:border-primary/50"
        />
        {query && (
          <button onClick={() => { setQuery(''); setResults([]) }} className="absolute right-2 top-1/2 -translate-y-1/2 text-textSecondary hover:text-textMain">
            <X size={12} />
          </button>
        )}
        {results.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-white/10 rounded-lg overflow-hidden shadow-2xl z-50">
            {results.map((r) => (
              <button
                key={r.id}
                onClick={() => selectResult(r.id)}
                className="w-full flex items-center gap-3 px-3 py-2 hover:bg-primary/10 text-left"
              >
                <span className={`text-xs px-1.5 py-0.5 rounded font-mono
                  ${r.type === 'function' ? 'bg-primary/20 text-primary' : ''}
                  ${r.type === 'class' ? 'bg-secondary/20 text-secondary' : ''}
                  ${r.type === 'file' ? 'bg-accent/20 text-accent' : ''}
                `}>
                  {r.type[0].toUpperCase()}
                </span>
                <div>
                  <div className="text-sm font-medium">{r.name}</div>
                  <div className="text-xs text-textSecondary">{r.file}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-textSecondary">
        <MessageSquare size={16} />
      </div>
    </header>
  )
}
