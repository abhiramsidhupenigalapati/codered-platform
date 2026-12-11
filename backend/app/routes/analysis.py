from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Project, Node, File
from app.schemas import FileSource
from app.services.repository_service import run_analysis, get_file_source

router = APIRouter(prefix="/api/projects", tags=["analysis"])


@router.post("/{project_id}/analyze")
async def analyze_project(
    project_id: int,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")

    if project.analysis_status == "analyzing":
        raise HTTPException(409, "Analysis already in progress")

    analysis = await run_analysis(db, project_id, project.repository_path)

    return {
        "status": "completed",
        "files": len(analysis["files"]),
        "functions": len(analysis["functions"]),
        "classes": len(analysis["classes"]),
        "nodes": len(analysis["graph"]["nodes"]),
        "edges": len(analysis["graph"]["edges"]),
    }


@router.get("/{project_id}/files/{file_path:path}", response_model=FileSource)
async def get_file_source_code(
    project_id: int,
    file_path: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")

    file_result = await db.execute(
        select(File).where(File.project_id == project_id, File.file_path == file_path)
    )
    file_obj = file_result.scalar_one_or_none()

    try:
        source = await get_file_source(project.repository_path, file_path)
    except FileNotFoundError as e:
        raise HTTPException(404, str(e))

    if file_obj:
        return FileSource(
            file_id=file_obj.id,
            file_path=file_obj.file_path,
            file_name=file_obj.file_name,
            language=file_obj.language,
            total_lines=file_obj.total_lines,
            source_code=source,
        )
    else:
        from pathlib import Path
        return FileSource(
            file_id=0,
            file_path=file_path,
            file_name=Path(file_path).name,
            language="text",
            total_lines=source.count("\n") + 1,
            source_code=source,
        )
