import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Project, Node, Edge
from app.schemas import ImpactResponse, ImpactItem, NodeDetail
from app.services.graph_service import build_graph, compute_impact

router = APIRouter(prefix="/api/projects", tags=["impact"])


@router.get("/{project_id}/impact/{node_id:path}", response_model=ImpactResponse)
async def analyze_impact(project_id: int, node_id: str, db: AsyncSession = Depends(get_db)):
    proj_result = await db.execute(select(Project).where(Project.id == project_id))
    project = proj_result.scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")

    node_result = await db.execute(
        select(Node).where(Node.project_id == project_id, Node.node_id == node_id)
    )
    target_node = node_result.scalar_one_or_none()
    if not target_node:
        raise HTTPException(404, "Node not found")

    nodes_q = await db.execute(select(Node).where(Node.project_id == project_id))
    nodes = nodes_q.scalars().all()
    edges_q = await db.execute(select(Edge).where(Edge.project_id == project_id))
    edges = edges_q.scalars().all()

    graph_data = {
        "nodes": [{"id": n.node_id, "name": n.name, "type": n.node_type,
                   "file": n.file_path, "line": n.start_line} for n in nodes],
        "edges": [{"source": e.source_node_id, "target": e.target_node_id,
                   "type": e.relationship_type, "confidence": e.confidence} for e in edges],
    }
    G = build_graph(graph_data)
    result = compute_impact(G, node_id)

    affected = result["affected"]
    affected_files = result["affected_files"]

    impact_items = [
        ImpactItem(
            node_id=item["node_id"],
            name=item["name"],
            file=item["file"],
            type=item["type"],
            depth=item["depth"],
            path=item["path"],
            confidence=item["confidence"],
        )
        for item in affected
    ]

    confirmed_count = sum(1 for i in impact_items if i.confidence == "confirmed")
    inferred_count = len(impact_items) - confirmed_count

    summary = (
        f"Modifying `{target_node.name}` in `{target_node.file_path}` could potentially affect "
        f"{len(impact_items)} function(s) across {len(affected_files)} file(s). "
        f"{confirmed_count} confirmed and {inferred_count} inferred. "
        "This is a static analysis result — not a guaranteed runtime breakage list."
    )

    return ImpactResponse(
        target=NodeDetail(
            id=target_node.node_id,
            name=target_node.name,
            type=target_node.node_type,
            file_path=target_node.file_path,
            start_line=target_node.start_line,
            end_line=target_node.end_line,
            metadata=json.loads(target_node.metadata_json or "{}"),
        ),
        affected_functions=impact_items,
        affected_files=affected_files,
        total_affected_functions=len(impact_items),
        total_affected_files=len(affected_files),
        summary=summary,
    )
