import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Project, Node, Edge
from app.schemas import GraphResponse, GraphNode, GraphEdge, NodeDetail, NodeDependencies
from app.services.graph_service import build_graph, get_node_dependencies
from app.services.repository_service import get_file_source

router = APIRouter(prefix="/api/projects", tags=["graph"])


async def _load_graph(project_id: int, db: AsyncSession):
    nodes_q = await db.execute(select(Node).where(Node.project_id == project_id))
    nodes = nodes_q.scalars().all()
    edges_q = await db.execute(select(Edge).where(Edge.project_id == project_id))
    edges = edges_q.scalars().all()
    return nodes, edges


@router.get("/{project_id}/graph", response_model=GraphResponse)
async def get_graph(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")
    if project.analysis_status not in ("completed",):
        raise HTTPException(400, "Project has not been analyzed yet")

    nodes, edges = await _load_graph(project_id, db)

    graph_nodes = [
        GraphNode(
            id=n.node_id,
            name=n.name,
            file=n.file_path,
            type=n.node_type,
            line=n.start_line,
            end_line=n.end_line,
            metadata=json.loads(n.metadata_json or "{}"),
        )
        for n in nodes
    ]
    graph_edges = [
        GraphEdge(
            source=e.source_node_id,
            target=e.target_node_id,
            type=e.relationship_type,
            confidence=e.confidence,
        )
        for e in edges
    ]
    return GraphResponse(nodes=graph_nodes, edges=graph_edges)


@router.get("/{project_id}/nodes/{node_id:path}", response_model=NodeDetail)
async def get_node(project_id: int, node_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Node).where(Node.project_id == project_id, Node.node_id == node_id)
    )
    node = result.scalar_one_or_none()
    if not node:
        raise HTTPException(404, "Node not found")
    return NodeDetail(
        id=node.node_id,
        name=node.name,
        type=node.node_type,
        file_path=node.file_path,
        start_line=node.start_line,
        end_line=node.end_line,
        metadata=json.loads(node.metadata_json or "{}"),
    )


@router.get("/{project_id}/nodes/{node_id:path}/dependencies", response_model=NodeDependencies)
async def get_node_deps(project_id: int, node_id: str, db: AsyncSession = Depends(get_db)):
    proj_result = await db.execute(select(Project).where(Project.id == project_id))
    project = proj_result.scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")

    node_result = await db.execute(
        select(Node).where(Node.project_id == project_id, Node.node_id == node_id)
    )
    node = node_result.scalar_one_or_none()
    if not node:
        raise HTTPException(404, "Node not found")

    nodes, edges = await _load_graph(project_id, db)
    graph_data = {
        "nodes": [{"id": n.node_id, "name": n.name, "type": n.node_type,
                   "file": n.file_path, "line": n.start_line,
                   "metadata": json.loads(n.metadata_json or "{}")} for n in nodes],
        "edges": [{"source": e.source_node_id, "target": e.target_node_id,
                   "type": e.relationship_type, "confidence": e.confidence} for e in edges],
    }
    G = build_graph(graph_data)
    deps = get_node_dependencies(G, node_id)

    def to_detail(d: dict) -> NodeDetail:
        return NodeDetail(
            id=d["id"],
            name=d.get("name", d["id"]),
            type=d.get("type", "unknown"),
            file_path=d.get("file", ""),
            start_line=d.get("line", 0),
            end_line=d.get("end_line", 0),
            metadata=d.get("metadata", {}),
        )

    # Source code for the selected node
    source_code = None
    if node.node_type == "function":
        meta = json.loads(node.metadata_json or "{}")
        source_code = meta.get("source")
        if not source_code and node.file_path:
            try:
                full_source = await get_file_source(project.repository_path, node.file_path)
                lines = full_source.splitlines()
                start = max(0, node.start_line - 1)
                end = min(len(lines), node.end_line)
                source_code = "\n".join(lines[start:end])
            except Exception:
                pass

    return NodeDependencies(
        node=to_detail({"id": node.node_id, "name": node.name, "type": node.node_type,
                        "file": node.file_path, "line": node.start_line,
                        "end_line": node.end_line,
                        "metadata": json.loads(node.metadata_json or "{}")}),
        callers=[to_detail(c) for c in deps["callers"]],
        callees=[to_detail(c) for c in deps["callees"]],
        source_code=source_code,
    )
