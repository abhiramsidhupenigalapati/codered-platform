import { FileCode2, Layers, GitBranch, Network, CheckCircle2 } from 'lucide-react'
import type { GraphData, Project } from '../types'

interface Props {
  graphData: GraphData | null
  project: Project
}

export default function StatsBar({ graphData, project }: Props) {
  if (!graphData) return null

  const fileCount = graphData.nodes.filter((n) => n.type === 'file').length
  const funcCount = graphData.nodes.filter((n) => n.type === 'function').length
  const classCount = graphData.nodes.filter((n) => n.type === 'class').length
  const edgeCount = graphData.edges.length
  const callEdges = graphData.edges.filter((e) => e.type === 'calls').length
  const importEdges = graphData.edges.filter((e) => e.type === 'imports').length

  const stats = [
    { icon: FileCode2, label: 'Files', value: fileCount, color: 'text-accent' },
    { icon: Layers, label: 'Functions', value: funcCount, color: 'text-primary' },
    { icon: Layers, label: 'Classes', value: classCount, color: 'text-secondary' },
    { icon: GitBranch, label: 'Call Edges', value: callEdges, color: 'text-success' },
    { icon: Network, label: 'Imports', value: importEdges, color: 'text-primary' },
    { icon: CheckCircle2, label: 'Total Edges', value: edgeCount, color: 'text-textSecondary' },
  ]

  return (
    <div className="border-b border-white/5 bg-sidebar px-4 py-2 flex items-center gap-6 overflow-x-auto flex-shrink-0">
      <div className="flex items-center gap-1 mr-2">
        <div className={`w-2 h-2 rounded-full ${project.analysis_status === 'completed' ? 'bg-success' : 'bg-accent'} animate-pulse`} />
        <span className="text-xs text-textSecondary capitalize">{project.analysis_status}</span>
      </div>
      {stats.map((s) => (
        <div key={s.label} className="flex items-center gap-1.5 text-xs whitespace-nowrap">
          <s.icon size={12} className={s.color} />
          <span className="font-semibold text-textMain">{s.value}</span>
          <span className="text-textSecondary">{s.label}</span>
        </div>
      ))}
    </div>
  )
}
