import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Project, Node, Edge, ChatHistory
from app.schemas import ChatRequest, ChatResponse, ChatHistoryItem
from app.services.graph_service import build_graph
from app.services.ai_service import answer_question
from app.services.repository_service import get_file_source

router = APIRouter(prefix="/api/projects", tags=["chat"])


@router.post("/{project_id}/chat", response_model=ChatResponse)
async def chat(project_id: int, body: ChatRequest, db: AsyncSession = Depends(get_db)):
    proj_result = await db.execute(select(Project).where(Project.id == project_id))
    project = proj_result.scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")
    if project.analysis_status != "completed":
        raise HTTPException(400, "Project must be analyzed before chatting")

    nodes_q = await db.execute(select(Node).where(Node.project_id == project_id))
    nodes = nodes_q.scalars().all()
    edges_q = await db.execute(select(Edge).where(Edge.project_id == project_id))
    edges = edges_q.scalars().all()

    graph_data = {
        "nodes": [{"id": n.node_id, "name": n.name, "type": n.node_type,
                   "file": n.file_path, "line": n.start_line,
                   "metadata": json.loads(n.metadata_json or "{}")} for n in nodes],
        "edges": [{"source": e.source_node_id, "target": e.target_node_id,
                   "type": e.relationship_type, "confidence": e.confidence} for e in edges],
    }

    # Gather relevant source snippets based on keyword matching
    q_lower = body.question.lower()
    source_snippets = []
    seen_files: set[str] = set()
    for node in nodes:
        if node.node_type not in ("function", "class"):
            continue
        if node.name.lower() not in q_lower and node.file_path.lower() not in q_lower:
            continue
        if node.file_path in seen_files:
            continue
        try:
            meta = json.loads(node.metadata_json or "{}")
            snippet = meta.get("source", "")
            if not snippet:
                full = await get_file_source(project.repository_path, node.file_path)
                lines = full.splitlines()
                start = max(0, node.start_line - 1)
                end = min(len(lines), node.end_line)
                snippet = "\n".join(lines[start:end])
            source_snippets.append({
                "file": node.file_path,
                "start": node.start_line,
                "end": node.end_line,
                "code": snippet[:1000],
            })
            seen_files.add(node.file_path)
        except Exception:
            pass

    result = await answer_question(body.question, graph_data, source_snippets)

    # Persist chat history
    db.add(ChatHistory(
        project_id=project_id,
        question=body.question,
        answer=result["answer"],
    ))
    await db.commit()

    return ChatResponse(**result)


@router.get("/{project_id}/chat/history", response_model=list[ChatHistoryItem])
async def get_chat_history(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ChatHistory)
        .where(ChatHistory.project_id == project_id)
        .order_by(ChatHistory.created_at.asc())
    )
    return result.scalars().all()


@router.get("/{project_id}/flow/{node_id:path}")
async def get_flow(project_id: int, node_id: str, db: AsyncSession = Depends(get_db)):
    from app.services.graph_service import generate_execution_flow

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
    flow = generate_execution_flow(G, node_id)
    return {
        "root": flow,
        "note": "Static execution-flow approximation. Not a runtime trace.",
    }
