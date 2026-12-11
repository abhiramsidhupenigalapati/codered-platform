"""
Handles project creation, file tree building, and source retrieval.
"""
import os
import json
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.models import Project, File, Node, Edge
from app.services.ast_analyzer import analyze_repository
from app.services.graph_service import build_graph

IGNORED_DIRS = {
    "__pycache__", ".git", "node_modules", ".venv", "venv",
    "env", "dist", "build", ".mypy_cache", ".pytest_cache",
}


# ── File tree ─────────────────────────────────────────────────────────────────

def build_file_tree(repo_path: str) -> list[dict]:
    """Return a nested tree of dicts representing the repo structure."""
    base = Path(repo_path)

    def _walk(directory: Path) -> list[dict]:
        children = []
        try:
            entries = sorted(directory.iterdir(), key=lambda p: (p.is_file(), p.name.lower()))
        except PermissionError:
            return []
        for entry in entries:
            if entry.name in IGNORED_DIRS or entry.name.startswith("."):
                continue
            if entry.is_dir():
                children.append({
                    "name": entry.name,
                    "path": str(entry.relative_to(base)).replace("\\", "/"),
                    "type": "directory",
                    "children": _walk(entry),
                })
            else:
                ext = entry.suffix.lower()
                lang = _lang_from_ext(ext)
                children.append({
                    "name": entry.name,
                    "path": str(entry.relative_to(base)).replace("\\", "/"),
                    "type": "file",
                    "language": lang,
                    "total_lines": _count_lines(entry),
                    "children": None,
                })
        return children

    return _walk(base)


def _lang_from_ext(ext: str) -> str:
    return {
        ".py": "python", ".js": "javascript", ".ts": "typescript",
        ".jsx": "javascript", ".tsx": "typescript", ".java": "java",
        ".go": "go", ".rs": "rust", ".cpp": "cpp", ".c": "c",
        ".cs": "csharp", ".rb": "ruby", ".php": "php",
    }.get(ext, "text")


def _count_lines(path: Path) -> int:
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as fh:
            return sum(1 for _ in fh)
    except Exception:
        return 0


# ── Persistence ───────────────────────────────────────────────────────────────

async def persist_analysis(db: AsyncSession, project_id: int, analysis: dict):
    """Write analysis results to DB, replacing any previous analysis."""
    # Clear old data
    await db.execute(delete(Edge).where(Edge.project_id == project_id))
    await db.execute(delete(Node).where(Node.project_id == project_id))
    await db.execute(delete(File).where(File.project_id == project_id))
    await db.flush()

    # Files
    for f in analysis["files"]:
        db.add(File(
            project_id=project_id,
            file_path=f["file_path"],
            file_name=f["file_name"],
            language=f.get("language", "python"),
            total_lines=f.get("total_lines", 0),
        ))

    # Nodes
    for n in analysis["graph"]["nodes"]:
        db.add(Node(
            project_id=project_id,
            node_id=n["id"],
            node_type=n["type"],
            name=n["name"],
            file_path=n["file"],
            start_line=n.get("line", 0),
            end_line=n.get("end_line", 0),
            metadata_json=json.dumps(n.get("metadata", {})),
        ))

    await db.flush()

    # Edges
    for e in analysis["graph"]["edges"]:
        db.add(Edge(
            project_id=project_id,
            source_node_id=e["source"],
            target_node_id=e["target"],
            relationship_type=e["type"],
            confidence=e.get("confidence", "confirmed"),
        ))

    await db.commit()


async def run_analysis(db: AsyncSession, project_id: int, repo_path: str) -> dict:
    """Full analysis pipeline: parse → persist → return graph."""
    # Mark in-progress
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise ValueError("Project not found")

    project.analysis_status = "analyzing"
    await db.commit()

    try:
        analysis = analyze_repository(repo_path)
        await persist_analysis(db, project_id, analysis)
        project.analysis_status = "completed"
        await db.commit()
        return analysis
    except Exception as e:
        project.analysis_status = "failed"
        await db.commit()
        raise e


async def get_file_source(repo_path: str, file_path: str) -> str:
    """Read raw source of a file within the repo."""
    full = Path(repo_path) / file_path
    try:
        with open(full, "r", encoding="utf-8", errors="replace") as fh:
            return fh.read()
    except Exception as e:
        raise FileNotFoundError(f"Cannot read {file_path}: {e}")
