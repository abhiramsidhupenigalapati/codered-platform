"""Safe ZIP extraction with path-traversal protection."""
import zipfile
import os
import shutil
from pathlib import Path
from typing import Tuple

IGNORED_DIRS = {
    "__pycache__", ".git", ".svn", "node_modules", ".venv", "venv",
    "env", ".env", "dist", "build", ".mypy_cache", ".pytest_cache",
    ".tox", "eggs", ".eggs", "*.egg-info", ".idea", ".vscode",
    "htmlcov", ".coverage",
}

SUPPORTED_EXTENSIONS = {".py", ".js", ".ts", ".jsx", ".tsx", ".java", ".go",
                        ".rs", ".cpp", ".c", ".h", ".cs", ".rb", ".php",
                        ".md", ".txt", ".json", ".yaml", ".yml", ".toml",
                        ".cfg", ".ini", ".env"}

MAX_FILES = 2000
MAX_EXTRACT_BYTES = 100 * 1024 * 1024  # 100 MB


def _is_ignored(path_parts: list[str]) -> bool:
    for part in path_parts:
        if part in IGNORED_DIRS or part.endswith(".egg-info"):
            return True
    return False


def validate_and_extract(zip_path: str, extract_to: str) -> Tuple[bool, str, int]:
    """
    Validate a ZIP file and extract it safely.
    Returns (success, message, file_count).
    """
    extract_path = Path(extract_to)
    extract_path.mkdir(parents=True, exist_ok=True)

    try:
        with zipfile.ZipFile(zip_path, "r") as zf:
            members = zf.infolist()

            # Path traversal check
            for member in members:
                member_path = Path(member.filename)
                try:
                    resolved = (extract_path / member_path).resolve()
                    resolved.relative_to(extract_path.resolve())
                except ValueError:
                    return False, f"Path traversal detected in: {member.filename}", 0

            # Size check
            total_bytes = sum(m.file_size for m in members)
            if total_bytes > MAX_EXTRACT_BYTES:
                return False, f"Repository too large ({total_bytes // 1024 // 1024} MB). Max 100 MB.", 0

            if len(members) > MAX_FILES:
                return False, f"Too many files ({len(members)}). Max {MAX_FILES}.", 0

            # Extract
            zf.extractall(extract_path)

        # Count usable files
        file_count = 0
        for root, dirs, files in os.walk(extract_path):
            # Prune ignored dirs in-place
            dirs[:] = [d for d in dirs if d not in IGNORED_DIRS and not d.endswith(".egg-info")]
            file_count += len(files)

        return True, "Extracted successfully.", file_count

    except zipfile.BadZipFile:
        return False, "Invalid ZIP file.", 0
    except Exception as e:
        return False, f"Extraction error: {str(e)}", 0


def get_top_level_dir(extract_path: str) -> str:
    """
    If the ZIP contained a single top-level folder, return its path.
    Otherwise return extract_path itself.
    """
    items = list(Path(extract_path).iterdir())
    if len(items) == 1 and items[0].is_dir():
        return str(items[0])
    return extract_path


def cleanup_extraction(path: str):
    """Remove an extracted repository directory."""
    if os.path.exists(path):
        shutil.rmtree(path, ignore_errors=True)
