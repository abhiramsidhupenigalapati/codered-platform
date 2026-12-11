export interface Project {
  id: number
  project_name: string
  repository_name: string
  repository_path: string
  created_at: string
  analysis_status: 'pending' | 'analyzing' | 'completed' | 'failed'
}

export interface FileTreeNode {
  name: string
  path: string
  type: 'file' | 'directory'
  language?: string
  total_lines?: number
  children?: FileTreeNode[]
}

export interface GraphNode {
  id: string
  name: string
  file: string
  type: 'file' | 'function' | 'class' | 'module'
  line: number
  end_line?: number
  metadata?: Record<string, unknown>
}

export interface GraphEdge {
  source: string
  target: string
  type: 'imports' | 'calls' | 'contains' | 'inherits' | 'depends_on'
  confidence: 'confirmed' | 'inferred'
}

export interface GraphData {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export interface NodeDetail {
  id: string
  name: string
  type: string
  file_path: string
  start_line: number
  end_line: number
  metadata: Record<string, unknown>
}

export interface NodeDependencies {
  node: NodeDetail
  callers: NodeDetail[]
  callees: NodeDetail[]
  source_code?: string
}

export interface ImpactItem {
  node_id: string
  name: string
  file: string
  type: string
  depth: number
  path: string[]
  confidence: string
}

export interface ImpactResponse {
  target: NodeDetail
  affected_functions: ImpactItem[]
  affected_files: string[]
  total_affected_functions: number
  total_affected_files: number
  summary: string
}

export interface ChatMessage {
  id: string
  question: string
  answer: string
  references?: Array<{ file: string; line: number; name: string }>
  highlight_nodes?: string[]
  mode?: string
  created_at?: string
}

export interface AnalysisStats {
  status: string
  files: number
  functions: number
  classes: number
  nodes: number
  edges: number
}

export interface FlowStep {
  id: string
  label: string
  type: string
  file?: string
  line?: number
  children?: FlowStep[]
}
