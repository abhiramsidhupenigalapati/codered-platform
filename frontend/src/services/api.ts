import axios from 'axios'
import type {
  Project,
  GraphData,
  NodeDependencies,
  ImpactResponse,
  ChatMessage,
  AnalysisStats,
  FileTreeNode,
} from '../types'
const api = axios.create({
  baseURL: 'https://codered-backend-xl36.onrender.com',
  timeout: 60000,
})

// ── Projects ──────────────────────────────────────────────────────────────────

export const listProjects = async (): Promise<Project[]> => {
  const { data } = await api.get('/api/projects')
  return data
}

export const getProject = async (id: number): Promise<Project> => {
  const { data } = await api.get(`/api/projects/${id}`)
  return data
}

export const uploadRepository = async (
  file: File,
  projectName: string,
  onProgress?: (p: number) => void,
): Promise<Project> => {
  const form = new FormData()
  form.append('file', file)
  form.append('project_name', projectName)
  const { data } = await api.post('/api/projects/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100))
    },
  })
  return data
}

export const loadSampleProject = async (): Promise<Project> => {
  const { data } = await api.post('/api/projects/sample')
  return data
}

export const deleteProject = async (id: number): Promise<void> => {
  await api.delete(`/api/projects/${id}`)
}

// ── Analysis ──────────────────────────────────────────────────────────────────

export const analyzeProject = async (id: number): Promise<AnalysisStats> => {
  const { data } = await api.post(`/api/projects/${id}/analyze`)
  return data
}

export const getFileTree = async (id: number): Promise<{ tree: FileTreeNode[]; repository_path: string }> => {
  const { data } = await api.get(`/api/projects/${id}/files`)
  return data
}

export const getFileSource = async (projectId: number, filePath: string) => {
  const { data } = await api.get(`/api/projects/${projectId}/files/${filePath}`)
  return data
}

// ── Graph ─────────────────────────────────────────────────────────────────────

export const getGraph = async (id: number): Promise<GraphData> => {
  const { data } = await api.get(`/api/projects/${id}/graph`)
  return data
}

export const getNodeDependencies = async (
  projectId: number,
  nodeId: string,
): Promise<NodeDependencies> => {
  const { data } = await api.get(
    `/api/projects/${projectId}/nodes/${encodeURIComponent(nodeId)}/dependencies`,
  )
  return data
}

// ── Impact ────────────────────────────────────────────────────────────────────

export const getImpact = async (
  projectId: number,
  nodeId: string,
): Promise<ImpactResponse> => {
  const { data } = await api.get(
    `/api/projects/${projectId}/impact/${encodeURIComponent(nodeId)}`,
  )
  return data
}

// ── Execution flow ────────────────────────────────────────────────────────────

export const getFlow = async (projectId: number, nodeId: string) => {
  const { data } = await api.get(
    `/api/projects/${projectId}/flow/${encodeURIComponent(nodeId)}`,
  )
  return data
}

// ── Chat ──────────────────────────────────────────────────────────────────────

export const sendChatMessage = async (
  projectId: number,
  question: string,
): Promise<Omit<ChatMessage, 'id' | 'question'>> => {
  const { data } = await api.post(`/api/projects/${projectId}/chat`, { question })
  return data
}

export const getChatHistory = async (projectId: number): Promise<ChatMessage[]> => {
  const { data } = await api.get(`/api/projects/${projectId}/chat/history`)
  return data.map((item: { id: number; question: string; answer: string; created_at: string }) => ({
    ...item,
    id: String(item.id),
  }))
}
