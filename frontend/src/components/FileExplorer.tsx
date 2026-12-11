import { useState } from 'react'
import {
  FolderOpen, FolderClosed, FileCode2, FileText, ChevronRight,
  FileJson, File
} from 'lucide-react'
import type { FileTreeNode, GraphNode, NodeDetail } from '../types'

function fileIcon(name: string) {
  const ext = name.split('.').pop()?.toLowerCase()
  if (['py', 'js', 'ts', 'jsx', 'tsx'].includes(ext || ''))
    return <FileCode2 size={13} className="text-primary flex-shrink-0" />
  if (['json', 'yaml', 'yml', 'toml'].includes(ext || ''))
    return <FileJson size={13} className="text-accent flex-shrink-0" />
  if (['md', 'txt', 'rst'].includes(ext || ''))
    return <FileText size={13} className="text-textSecondary flex-shrink-0" />
  return <File size={13} className="text-textSecondary flex-shrink-0" />
}

interface Props {
  tree: FileTreeNode[]
  projectId: number
  onFileSelect: (path: string) => void
  onNodeSelect: (node: NodeDetail) => void
  graphNodes: GraphNode[]
  depth?: number
}

function TreeItem({
  node, projectId, onFileSelect, onNodeSelect, graphNodes, depth = 0
}: {
  node: FileTreeNode
  projectId: number
  onFileSelect: (path: string) => void
  onNodeSelect: (node: NodeDetail) => void
  graphNodes: GraphNode[]
  depth?: number
}) {
  const [open, setOpen] = useState(depth < 1)
  const pad = depth * 12 + 8

  if (node.type === 'directory') {
    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className="w-full flex items-center gap-1.5 py-1 hover:bg-card/50 transition-colors text-sm"
          style={{ paddingLeft: `${pad}px` }}
        >
          <ChevronRight size={12} className={`text-textSecondary transition-transform ${open ? 'rotate-90' : ''}`} />
          {open
            ? <FolderOpen size={13} className="text-accent flex-shrink-0" />
            : <FolderClosed size={13} className="text-accent flex-shrink-0" />}
          <span className="text-textSecondary truncate">{node.name}</span>
        </button>
        {open && node.children?.map((child) => (
          <TreeItem
            key={child.path}
            node={child}
            projectId={projectId}
            onFileSelect={onFileSelect}
            onNodeSelect={onNodeSelect}
            graphNodes={graphNodes}
            depth={depth + 1}
          />
        ))}
      </div>
    )
  }

  // File – show functions from graph
  const fileFunctions = graphNodes.filter(
    (n) => n.type === 'function' && n.file === node.path
  )

  return (
    <div>
      <button
        onClick={() => onFileSelect(node.path)}
        className="w-full flex items-center gap-1.5 py-1 hover:bg-card/50 transition-colors text-sm group"
        style={{ paddingLeft: `${pad}px` }}
      >
        {fileIcon(node.name)}
        <span className="truncate text-textMain/80 group-hover:text-textMain transition-colors">{node.name}</span>
        {node.total_lines && (
          <span className="ml-auto mr-2 text-xs text-textSecondary/50">{node.total_lines}L</span>
        )}
      </button>
      {fileFunctions.map((fn) => (
        <button
          key={fn.id}
          onClick={() =>
            onNodeSelect({
              id: fn.id,
              name: fn.name,
              type: fn.type,
              file_path: fn.file,
              start_line: fn.line,
              end_line: fn.end_line ?? fn.line,
              metadata: (fn.metadata as Record<string, unknown>) ?? {},
            })
          }
          className="w-full flex items-center gap-1.5 py-0.5 hover:bg-primary/5 transition-colors text-xs"
          style={{ paddingLeft: `${pad + 16}px` }}
        >
          <span className="text-primary/70 font-mono">ƒ</span>
          <span className="text-textSecondary truncate">{fn.name}</span>
          <span className="ml-auto mr-2 text-textSecondary/40">{fn.line}</span>
        </button>
      ))}
    </div>
  )
}

export default function FileExplorer({ tree, projectId, onFileSelect, onNodeSelect, graphNodes }: Props) {
  return (
    <div className="p-2">
      <div className="text-xs font-semibold text-textSecondary uppercase tracking-wider px-2 py-2 mb-1">
        Repository
      </div>
      {tree.length === 0 ? (
        <p className="text-xs text-textSecondary px-2">No files found</p>
      ) : (
        tree.map((node) => (
          <TreeItem
            key={node.path}
            node={node}
            projectId={projectId}
            onFileSelect={onFileSelect}
            onNodeSelect={onNodeSelect}
            graphNodes={graphNodes}
          />
        ))
      )}
    </div>
  )
}
