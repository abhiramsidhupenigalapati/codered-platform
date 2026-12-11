import { useState, useEffect } from 'react'
import { Loader2, ArrowRight, Zap, AlertCircle, ChevronDown, ChevronUp, Code2 } from 'lucide-react'
import { getNodeDependencies, getImpact, getFlow, getFileSource } from '../services/api'
import type { NodeDetail, NodeDependencies, ImpactResponse, FlowStep } from '../types'

interface Props {
  selectedNode: NodeDetail | null
  projectId: number
  onNodeSelect: (node: NodeDetail) => void
  onHighlight: (nodes: string[]) => void
}

function FlowTree({ step, depth = 0 }: { step: FlowStep; depth?: number }) {
  return (
    <div style={{ paddingLeft: depth * 16 }}>
      <div className={`flex items-center gap-1.5 py-0.5 text-xs ${depth === 0 ? 'text-primary font-semibold' : 'text-textSecondary'}`}>
        {depth > 0 && <ArrowRight size={10} className="text-primary/50 flex-shrink-0" />}
        <span className="font-mono">{step.label}</span>
        {step.file && <span className="text-textSecondary/50 ml-1">{step.file.split('/').pop()}</span>}
      </div>
      {step.children?.map((child, i) => (
        <FlowTree key={i} step={child} depth={depth + 1} />
      ))}
    </div>
  )
}

export default function NodePanel({ selectedNode, projectId, onNodeSelect, onHighlight }: Props) {
  const [deps, setDeps] = useState<NodeDependencies | null>(null)
  const [impact, setImpact] = useState<ImpactResponse | null>(null)
  const [flow, setFlow] = useState<FlowStep | null>(null)
  const [sourceCode, setSourceCode] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingImpact, setLoadingImpact] = useState(false)
  const [loadingFlow, setLoadingFlow] = useState(false)
  const [showSource, setShowSource] = useState(true)
  const [showImpact, setShowImpact] = useState(false)
  const [showFlow, setShowFlow] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!selectedNode) return
    setDeps(null)
    setImpact(null)
    setFlow(null)
    setSourceCode(null)
    setError('')
    setLoading(true)

    getNodeDependencies(projectId, selectedNode.id)
      .then((d) => {
        setDeps(d)
        if (d.source_code) {
          setSourceCode(d.source_code)
        } else if (selectedNode.file_path) {
          return getFileSource(projectId, selectedNode.file_path).then((src) => {
            const lines = src.source_code.split('\n')
            const start = Math.max(0, selectedNode.start_line - 1)
            const end = Math.min(lines.length, selectedNode.end_line)
            setSourceCode(lines.slice(start, end).join('\n'))
          })
        }
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [selectedNode, projectId])

  const loadImpact = async () => {
    if (!selectedNode) return
    setLoadingImpact(true)
    try {
      const imp = await getImpact(projectId, selectedNode.id)
      setImpact(imp)
      setShowImpact(true)
      onHighlight([selectedNode.id, ...imp.affected_functions.map((f) => f.node_id)])
    } catch (e: Error | unknown) {
      setError((e as Error).message)
    } finally {
      setLoadingImpact(false)
    }
  }

  const loadFlow = async () => {
    if (!selectedNode) return
    setLoadingFlow(true)
    try {
      const f = await getFlow(projectId, selectedNode.id)
      setFlow(f.root)
      setShowFlow(true)
    } catch (e: Error | unknown) {
      setError((e as Error).message)
    } finally {
      setLoadingFlow(false)
    }
  }

  if (!selectedNode) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-textSecondary p-6 text-center">
        <Code2 size={32} className="mb-3 opacity-30" />
        <p className="text-sm">Click any node in the graph to explore it here.</p>
      </div>
    )
  }

  const typeColor: Record<string, string> = {
    function: 'text-primary bg-primary/10',
    class: 'text-secondary bg-secondary/10',
    file: 'text-accent bg-accent/10',
    module: 'text-success bg-success/10',
  }

  return (
    <div className="overflow-y-auto h-full p-4 space-y-4">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-xs px-2 py-0.5 rounded font-mono capitalize ${typeColor[selectedNode.type] ?? 'text-textSecondary bg-card'}`}>
            {selectedNode.type}
          </span>
          {selectedNode.start_line > 0 && (
            <span className="text-xs text-textSecondary">line {selectedNode.start_line}–{selectedNode.end_line}</span>
          )}
        </div>
        <h2 className="font-bold text-lg font-mono break-all">{selectedNode.name}</h2>
        <p className="text-xs text-textSecondary mt-1 break-all">{selectedNode.file_path}</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-danger text-xs">
          <AlertCircle size={12} /> {error}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        <button
          onClick={loadImpact}
          disabled={loadingImpact}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-card border border-white/10 hover:border-primary/40 text-xs transition-colors disabled:opacity-50"
        >
          {loadingImpact ? <Loader2 size={12} className="animate-spin" /> : <Zap size={12} className="text-accent" />}
          Analyze Impact
        </button>
        <button
          onClick={loadFlow}
          disabled={loadingFlow}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-card border border-white/10 hover:border-primary/40 text-xs transition-colors disabled:opacity-50"
        >
          {loadingFlow ? <Loader2 size={12} className="animate-spin" /> : <ArrowRight size={12} className="text-primary" />}
          Execution Flow
        </button>
      </div>

      {loading && <div className="flex items-center gap-2 text-textSecondary text-sm"><Loader2 size={14} className="animate-spin" /> Loading…</div>}

      {/* Callers */}
      {deps && deps.callers.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-textSecondary uppercase tracking-wider mb-2">Called by</h3>
          <div className="space-y-1">
            {deps.callers.map((c) => (
              <button
                key={c.id}
                onClick={() => onNodeSelect(c)}
                className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-card text-left text-xs group"
              >
                <span className="font-mono text-primary group-hover:text-secondary transition-colors">{c.name}</span>
                <span className="text-textSecondary/50 ml-auto">{c.file_path.split('/').pop()}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Callees */}
      {deps && deps.callees.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-textSecondary uppercase tracking-wider mb-2">Calls</h3>
          <div className="space-y-1">
            {deps.callees.map((c) => (
              <button
                key={c.id}
                onClick={() => onNodeSelect(c)}
                className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-card text-left text-xs group"
              >
                <span className="font-mono text-secondary group-hover:text-primary transition-colors">{c.name}</span>
                <span className="text-textSecondary/50 ml-auto">{c.file_path.split('/').pop()}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Source code */}
      {sourceCode && (
        <div>
          <button
            onClick={() => setShowSource(!showSource)}
            className="flex items-center gap-2 text-xs font-semibold text-textSecondary uppercase tracking-wider mb-2 w-full"
          >
            Source Code
            {showSource ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          {showSource && (
            <pre className="text-xs bg-bg rounded-lg p-3 border border-white/5 overflow-x-auto text-textMain/90 leading-relaxed max-h-64">
              {sourceCode.split('\n').map((line, i) => (
                <div key={i} className="flex gap-3">
                  <span className="text-textSecondary/30 select-none w-6 text-right flex-shrink-0">
                    {selectedNode.start_line + i}
                  </span>
                  <span>{line}</span>
                </div>
              ))}
            </pre>
          )}
        </div>
      )}

      {/* Impact analysis */}
      {impact && showImpact && (
        <div>
          <button
            onClick={() => setShowImpact(!showImpact)}
            className="flex items-center gap-2 text-xs font-semibold text-textSecondary uppercase tracking-wider mb-2 w-full"
          >
            <Zap size={12} className="text-accent" /> Impact Analysis
            {showImpact ? <ChevronUp size={12} className="ml-auto" /> : <ChevronDown size={12} className="ml-auto" />}
          </button>
          <div className="p-3 rounded-lg bg-card border border-white/5 text-xs space-y-2">
            <p className="text-textSecondary">{impact.summary}</p>
            <div className="flex gap-4">
              <div>
                <span className="font-bold text-danger">{impact.total_affected_functions}</span>
                <span className="text-textSecondary ml-1">functions</span>
              </div>
              <div>
                <span className="font-bold text-accent">{impact.total_affected_files}</span>
                <span className="text-textSecondary ml-1">files</span>
              </div>
            </div>
            <div className="space-y-1">
              {impact.affected_functions.slice(0, 10).map((item) => (
                <div key={item.node_id} className="flex items-center gap-2">
                  <div className="w-1 h-1 rounded-full bg-danger/60 flex-shrink-0" style={{ marginLeft: `${(item.depth - 1) * 8}px` }} />
                  <span className="font-mono text-textMain/80">{item.name}</span>
                  <span className="text-textSecondary/50 ml-auto">{item.file.split('/').pop()}</span>
                  {item.confidence === 'inferred' && (
                    <span className="text-accent/60 text-[10px]">~inferred</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Execution flow */}
      {flow && showFlow && (
        <div>
          <button
            onClick={() => setShowFlow(!showFlow)}
            className="flex items-center gap-2 text-xs font-semibold text-textSecondary uppercase tracking-wider mb-2 w-full"
          >
            <ArrowRight size={12} className="text-primary" /> Execution Flow
            {showFlow ? <ChevronUp size={12} className="ml-auto" /> : <ChevronDown size={12} className="ml-auto" />}
          </button>
          <div className="p-3 rounded-lg bg-card border border-white/5">
            <p className="text-xs text-textSecondary/50 mb-2 italic">Static approximation · not a runtime trace</p>
            <FlowTree step={flow} />
          </div>
        </div>
      )}
    </div>
  )
}
