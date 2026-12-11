import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Code2, Loader2, AlertCircle } from 'lucide-react'
import { getProject, getGraph, getFileTree, analyzeProject } from '../services/api'
import type { Project, GraphData, FileTreeNode, NodeDetail } from '../types'
import FileExplorer from '../components/FileExplorer'
import CodeGraph from '../components/CodeGraph'
import NodePanel from '../components/NodePanel'
import AIChatPanel from '../components/AIChatPanel'
import TopNav from '../components/TopNav'
import StatsBar from '../components/StatsBar'

export default function ExplorerPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const id = Number(projectId)

  const [project, setProject] = useState<Project | null>(null)
  const [graphData, setGraphData] = useState<GraphData | null>(null)
  const [fileTree, setFileTree] = useState<FileTreeNode[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedNode, setSelectedNode] = useState<NodeDetail | null>(null)
  const [highlightedNodes, setHighlightedNodes] = useState<string[]>([])
  const [activePanel, setActivePanel] = useState<'node' | 'chat' | null>('chat')
  const [chatHighlight, setChatHighlight] = useState<string[]>([])

  const load = useCallback(async () => {
    try {
      const proj = await getProject(id)
      setProject(proj)

      if (proj.analysis_status === 'pending') {
        await analyzeProject(id)
      }

      const [graph, { tree }] = await Promise.all([
        getGraph(id),
        getFileTree(id),
      ])
      setGraphData(graph)
      setFileTree(tree)
    } catch (e: unknown) {
      setError((e as Error).message || 'Failed to load project')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  const handleNodeSelect = (node: NodeDetail) => {
    setSelectedNode(node)
    setActivePanel('node')
    setHighlightedNodes([node.id])
  }

  const handleChatHighlight = (nodes: string[]) => {
    setChatHighlight(nodes)
    setHighlightedNodes(nodes)
  }

  const handleFileSelect = (path: string) => {
    // Find matching file node and select it
    if (graphData) {
      const fileNode = graphData.nodes.find(n => n.type === 'file' && n.file === path)
      if (fileNode) {
        setHighlightedNodes([fileNode.id])
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="text-center">
          <Loader2 size={40} className="animate-spin text-primary mx-auto mb-4" />
          <p className="text-textSecondary">Loading project…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="text-center">
          <AlertCircle size={40} className="text-danger mx-auto mb-4" />
          <p className="text-danger mb-4">{error}</p>
          <button onClick={() => navigate('/dashboard')} className="px-4 py-2 bg-primary text-white rounded-lg">Back to Dashboard</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col overflow-hidden" style={{ height: '100vh' }}>
      {/* Top navigation */}
      <TopNav
        project={project!}
        onBack={() => navigate('/dashboard')}
        onHighlight={setHighlightedNodes}
        graphData={graphData}
        activePanel={activePanel}
        setActivePanel={setActivePanel}
      />

      {/* Stats bar */}
      <StatsBar graphData={graphData} project={project!} />

      {/* Main layout: left panel | center graph | right panel */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: File explorer */}
        <div className="w-64 border-r border-white/5 bg-sidebar overflow-y-auto flex-shrink-0">
          <FileExplorer
            tree={fileTree}
            projectId={id}
            onFileSelect={handleFileSelect}
            onNodeSelect={handleNodeSelect}
            graphNodes={graphData?.nodes ?? []}
          />
        </div>

        {/* Center: Graph */}
        <div className="flex-1 relative overflow-hidden">
          {graphData ? (
            <CodeGraph
              data={graphData}
              highlightedNodes={[...highlightedNodes, ...chatHighlight]}
              selectedNode={selectedNode}
              onNodeSelect={handleNodeSelect}
              projectId={id}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-textSecondary">
              <div className="text-center">
                <Code2 size={40} className="mx-auto mb-3 opacity-30" />
                <p>No graph data</p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Node details or AI chat */}
        <div className="w-96 border-l border-white/5 bg-sidebar flex flex-col overflow-hidden flex-shrink-0">
          {/* Panel tabs */}
          <div className="flex border-b border-white/5">
            <button
              onClick={() => setActivePanel('node')}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${activePanel === 'node' ? 'text-primary border-b-2 border-primary' : 'text-textSecondary hover:text-textMain'}`}
            >
              Node Details
            </button>
            <button
              onClick={() => setActivePanel('chat')}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${activePanel === 'chat' ? 'text-primary border-b-2 border-primary' : 'text-textSecondary hover:text-textMain'}`}
            >
              AI Assistant
            </button>
          </div>

          <div className="flex-1 overflow-hidden">
            {activePanel === 'node' ? (
              <NodePanel
                selectedNode={selectedNode}
                projectId={id}
                onNodeSelect={handleNodeSelect}
                onHighlight={setHighlightedNodes}
              />
            ) : (
              <AIChatPanel
                projectId={id}
                onHighlight={handleChatHighlight}
                selectedNode={selectedNode}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
