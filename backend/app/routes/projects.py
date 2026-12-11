import os
import shutil
from pathlib import Path
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models import Project
from app.schemas import ProjectOut, FileTreeNode
from app.utils.zip_handler import validate_and_extract, get_top_level_dir
from app.services.repository_service import build_file_tree
from app.config import settings

router = APIRouter(prefix="/api/projects", tags=["projects"])

UPLOAD_DIR = Path(settings.upload_dir)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@router.post("/upload", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def upload_repository(
    file: UploadFile = File(...),
    project_name: str = "My Project",
    db: AsyncSession = Depends(get_db),
):
    if not file.filename or not file.filename.endswith(".zip"):
        raise HTTPException(400, "Only ZIP files are accepted.")

    max_bytes = settings.max_upload_mb * 1024 * 1024
    contents = await file.read()
    if len(contents) > max_bytes:
        raise HTTPException(413, f"File exceeds {settings.max_upload_mb} MB limit.")

    # Save ZIP
    zip_path = UPLOAD_DIR / file.filename
    with open(zip_path, "wb") as fh:
        fh.write(contents)

    # Extract
    repo_name = Path(file.filename).stem
    extract_to = UPLOAD_DIR / repo_name
    if extract_to.exists():
        shutil.rmtree(extract_to)

    ok, msg, file_count = validate_and_extract(str(zip_path), str(extract_to))
    zip_path.unlink(missing_ok=True)

    if not ok:
        raise HTTPException(400, msg)

    # If single top-level folder, use it as root
    repo_root = get_top_level_dir(str(extract_to))

    # Persist project
    project = Project(
        project_name=project_name,
        repository_name=repo_name,
        repository_path=repo_root,
        analysis_status="pending",
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)
    return project


@router.get("", response_model=list[ProjectOut])
async def list_projects(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).order_by(Project.created_at.desc()))
    return result.scalars().all()


@router.get("/{project_id}", response_model=ProjectOut)
async def get_project(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")
    return project


@router.get("/{project_id}/files")
async def get_files(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")
    tree = build_file_tree(project.repository_path)
    return {"tree": tree, "repository_path": project.repository_path}


@router.post("/sample", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
async def load_sample_project(db: AsyncSession = Depends(get_db)):
    """Load the built-in sample repository."""
    sample_path = Path(__file__).parent.parent.parent.parent / "sample-repository"
    if not sample_path.exists():
        raise HTTPException(404, "Sample repository not found on disk.")

    project = Project(
        project_name="Sample Auth Project",
        repository_name="sample-repository",
        repository_path=str(sample_path),
        analysis_status="pending",
    )
    db.add(project)
    await db.commit()
    await db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(project_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Project).where(Project.id == project_id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(404, "Project not found")
    await db.delete(project)
    await db.commit()
