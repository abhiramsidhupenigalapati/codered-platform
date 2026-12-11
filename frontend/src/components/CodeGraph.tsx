import { useCallback, useMemo, useEffect } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  type Node,
  type Edge,
  MarkerType,
} from '@xyflow/react'
import type { GraphData, GraphNode, GraphEdge, NodeDetail } from '../types'

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore - CSS module
import '@xyflow/react/dist/style.css'

// ── Layout helper (hierarchical left-to-right) ────────────────────────────────

function layoutNodes(nodes: GraphNode[], _edges: GraphEdge[]): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()
  const fileNodes = nodes.filter((n) => n.type === 'file')
  const funcNodes = nodes.filter((n) => n.type === 'function')
  const classNodes = nodes.filter((n) => n.type === 'class')

  // Files: left column
  fileNodes.forEach((n, i) => {
    positions.set(n.id, { x: 50, y: 60 + i * 130 })
  })

  // Functions: group by file, center column
  const fnByFile = new Map<string, GraphNode[]>()
  funcNodes.forEach((fn) => {
    const key = fn.file
    if (!fnByFile.has(key)) fnByFile.set(key, [])
    fnByFile.get(key)!.push(fn)
  })
  let funcYOffset = 60
  fileNodes.forEach((f) => {
    const fns = fnByFile.get(f.file) || []
    const filePos = positions.get(f.id)!
    fns.forEach((fn, i) => {
      positions.set(fn.id, { x: 300, y: filePos.y + i * 90 })
      funcYOffset = Math.max(funcYOffset, filePos.y + i * 90 + 90)
    })
  })
  // Functions without a matched file
  funcNodes
    .filter((fn) => !positions.has(fn.id))
    .forEach((fn, i) => {
      positions.set(fn.id, { x: 300, y: funcYOffset + i * 90 })
    })

  // Classes: right column
  classNodes.forEach((n, i) => {
    positions.set(n.id, { x: 550, y: 60 + i * 130 })
  })

  // Any remaining nodes
  nodes
    .filter((n) => !positions.has(n.id))
    .forEach((n, i) => {
      positions.set(n.id, { x: 800, y: 60 + i * 100 })
    })

  return positions
}

// ── Node style helpers ────────────────────────────────────────────────────────

function nodeStyle(type: string, highlighted: boolean, selected: boolean) {
  const base: React.CSSProperties = {
    borderRadius: '10px',
    padding: '10px 14px',
    fontSize: '12px',
    fontFamily: 'monospace',
    minWidth: '140px',
    transition: 'all 0.2s',
    cursor: 'pointer',
  }
  const colorMap: Record<string, { bg: string; border: string; text: string }> = {
    file:     { bg: '#1a1a2e', border: '#F59E0B', text: '#F59E0B' },
    function: { bg: '#1a1a2e', border: '#8B5CF6', text: '#A78BFA' },
    class:    { bg: '#1a1a2e', border: '#A855F7', text: '#C084FC' },
    module:   { bg: '#1a1a2e', border: '#22C55E', text: '#4ADE80' },
  }
  const { bg, border, text } = colorMap[type] ?? colorMap.module
  return {
    ...base,
    background: highlighted || selected ? bg.replace('1a1a2e', '1e1b4b') : bg,
    border: `1.5px solid ${highlighted || selected ? border : border + '55'}`,
    color: text,
    boxShadow: highlighted || selected ? `0 0 16px ${border}55` : 'none',
    transform: selected ? 'scale(1.05)' : 'scale(1)',
  }
}

function edgeStyle(type: string, confidence: string): Partial<Edge> {
  const colorMap: Record<string, string> = {
    calls: '#8B5CF6',
    imports: '#F59E0B',
    contains: '#374151',
    inherits: '#A855F7',
    depends_on: '#EF4444',
  }
  const color = colorMap[type] ?? '#6B7280'
  return {
    style: {
      stroke: confidence === 'inferred' ? color + '70' : color,
      strokeWidth: type === 'calls' ? 2 : 1,
      strokeDasharray: confidence === 'inferred' ? '5,3' : undefined,
    },
    animated: type === 'calls',
    markerEnd: {
      type: MarkerType.ArrowClosed,
      color,
      width: 12,
      height: 12,
    },
  }
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
  data: GraphData
  highlightedNodes: string[]
  selectedNode: NodeDetail | null
  onNodeSelect: (node: NodeDetail) => void
  projectId: number
}

export default function CodeGraph({ data, highlightedNodes, selectedNode, onNodeSelect }: Props) {
  const positions = useMemo(() => layoutNodes(data.nodes, data.edges), [data])

  const rfNodes: Node[] = useMemo(
    () =>
      data.nodes.map((n) => {
        const pos = positions.get(n.id) ?? { x: 0, y: 0 }
        const highlighted = highlightedNodes.includes(n.id)
        const isSelected = selectedNode?.id === n.id
        return {
          id: n.id,
          position: pos,
          data: {
            label: (
              <div>
                <div className="font-bold truncate max-w-[130px]">{n.name}</div>
                {n.type !== 'file' && (
                  <div className="text-[10px] opacity-60 truncate max-w-[130px]">{n.file}</div>
                )}
                <div className="text-[10px] opacity-50 capitalize">{n.type}</div>
              </div>
            ),
          },
          style: nodeStyle(n.type, highlighted, isSelected),
          type: 'default',
        }
      }),
    [data.nodes, positions, highlightedNodes, selectedNode],
  )

  const rfEdges: Edge[] = useMemo(
    () =>
      data.edges
        .filter((e) => e.type !== 'contains') // hide contains edges to reduce clutter
        .map((e, i) => ({
          id: `e${i}-${e.source}-${e.target}`,
          source: e.source,
          target: e.target,
          label: e.type,
          labelStyle: { fill: '#A1A1AA', fontSize: 9 },
          labelBgStyle: { fill: '#11111B' },
          ...edgeStyle(e.type, e.confidence),
        })),
    [data.edges],
  )

  const [nodes, setNodes, onNodesChange] = useNodesState(rfNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(rfEdges)

  // Sync when data changes
  useEffect(() => { setNodes(rfNodes) }, [rfNodes, setNodes])
  useEffect(() => { setEdges(rfEdges) }, [rfEdges, setEdges])

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      const gn = data.nodes.find((n) => n.id === node.id)
      if (!gn) return
      onNodeSelect({
        id: gn.id,
        name: gn.name,
        type: gn.type,
        file_path: gn.file,
        start_line: gn.line,
        end_line: gn.end_line ?? gn.line,
        metadata: (gn.metadata as Record<string, unknown>) ?? {},
      })
    },
    [data.nodes, onNodeSelect],
  )

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      fitView
      fitViewOptions={{ padding: 0.2 }}
      minZoom={0.1}
      maxZoom={3}
      nodesDraggable
      panOnDrag
      zoomOnScroll
    >
      <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#1a1a2e" />
      <Controls
        style={{ background: '#171722', border: '1px solid rgba(139,92,246,0.3)' }}
        showInteractive={false}
      />
      <MiniMap
        style={{ background: '#11111B', border: '1px solid rgba(139,92,246,0.2)' }}
        nodeColor={(n) => {
          const type = (n.style as React.CSSProperties & { borderColor?: string })?.borderColor ?? '#8B5CF6'
          return type
        }}
        maskColor="rgba(9,9,15,0.8)"
      />
    </ReactFlow>
  )
}
