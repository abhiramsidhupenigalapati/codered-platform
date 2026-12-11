from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime


# ── Project ──────────────────────────────────────────────────────────────────

class ProjectCreate(BaseModel):
    project_name: str


class ProjectOut(BaseModel):
    id: int
    project_name: str
    repository_name: str
    repository_path: str
    created_at: datetime
    analysis_status: str

    class Config:
        from_attributes = True


# ── File ─────────────────────────────────────────────────────────────────────

class FileOut(BaseModel):
    id: int
    project_id: int
    file_path: str
    file_name: str
    language: str
    total_lines: int

    class Config:
        from_attributes = True


class FileTreeNode(BaseModel):
    name: str
    path: str
    type: str  # "file" | "directory"
    language: Optional[str] = None
    total_lines: Optional[int] = None
    children: Optional[List["FileTreeNode"]] = None


FileTreeNode.model_rebuild()


# ── Graph ─────────────────────────────────────────────────────────────────────

class GraphNode(BaseModel):
    id: str
    name: str
    file: str
    type: str  # file | function | class | module
    line: int
    end_line: Optional[int] = None
    metadata: Optional[dict] = None


class GraphEdge(BaseModel):
    source: str
    target: str
    type: str  # imports | calls | contains | inherits | depends_on
    confidence: str = "confirmed"


class GraphResponse(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]


# ── Node detail ───────────────────────────────────────────────────────────────

class NodeDetail(BaseModel):
    id: str
    name: str
    type: str
    file_path: str
    start_line: int
    end_line: int
    metadata: dict


class NodeDependencies(BaseModel):
    node: NodeDetail
    callers: List[NodeDetail]
    callees: List[NodeDetail]
    source_code: Optional[str] = None


# ── Impact ────────────────────────────────────────────────────────────────────

class ImpactItem(BaseModel):
    node_id: str
    name: str
    file: str
    type: str
    depth: int
    path: List[str]
    confidence: str


class ImpactResponse(BaseModel):
    target: NodeDetail
    affected_functions: List[ImpactItem]
    affected_files: List[str]
    total_affected_functions: int
    total_affected_files: int
    summary: str


# ── Execution flow ────────────────────────────────────────────────────────────

class FlowStep(BaseModel):
    id: str
    label: str
    type: str  # start | call | branch | end
    file: Optional[str] = None
    line: Optional[int] = None
    children: Optional[List["FlowStep"]] = None


FlowStep.model_rebuild()


class FlowResponse(BaseModel):
    root: FlowStep
    note: str = "Static execution-flow approximation. Not a runtime trace."


# ── Chat ──────────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)


class ChatResponse(BaseModel):
    answer: str
    references: List[dict] = []
    highlight_nodes: List[str] = []
    mode: str  # "ai" | "rule_based"


class ChatHistoryItem(BaseModel):
    id: int
    question: str
    answer: str
    created_at: datetime

    class Config:
        from_attributes = True


# ── File source ───────────────────────────────────────────────────────────────

class FileSource(BaseModel):
    file_id: int
    file_path: str
    file_name: str
    language: str
    total_lines: int
    source_code: str
