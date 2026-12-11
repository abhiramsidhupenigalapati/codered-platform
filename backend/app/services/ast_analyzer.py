"""
Python AST-based code analyzer.
Extracts functions, classes, imports, variables and function calls.
Relationships are labelled CONFIRMED (static) or INFERRED (best-effort cross-file resolution).
"""
import ast
import os
import json
from pathlib import Path
from typing import Any

IGNORED_DIRS = {
    "__pycache__", ".git", "node_modules", ".venv", "venv",
    "env", "dist", "build", ".mypy_cache", ".pytest_cache",
}


# ── Helpers ──────────────────────────────────────────────────────────────────

def _safe_node_id(file_path: str, name: str) -> str:
    """Create a stable graph-node ID from file + name."""
    stem = Path(file_path).stem
    return f"{stem}.{name}"


def _file_node_id(file_path: str) -> str:
    return f"file::{Path(file_path).name}"


def _call_name(node: ast.expr) -> str | None:
    """Extract the base callable name from an ast.Call node func."""
    if isinstance(node, ast.Name):
        return node.id
    if isinstance(node, ast.Attribute):
        return node.attr
    return None


def _get_source_segment(source_lines: list[str], start: int, end: int) -> str:
    return "".join(source_lines[start - 1: end])


# ── Per-file analyzer ─────────────────────────────────────────────────────────

class FileAnalyzer(ast.NodeVisitor):
    def __init__(self, file_path: str, source: str):
        self.file_path = file_path
        self.source = source
        self.source_lines = source.splitlines(keepends=True)
        self.module_name = Path(file_path).stem

        self.imports: list[dict] = []          # {name, alias, from_module}
        self.functions: list[dict] = []        # {name, start, end, params, calls, parent_class}
        self.classes: list[dict] = []          # {name, start, end, methods, bases}
        self._current_class: str | None = None

    # ── Imports ──────────────────────────────────────────────────────────────

    def visit_Import(self, node: ast.Import):
        for alias in node.names:
            self.imports.append({
                "name": alias.name,
                "alias": alias.asname,
                "from_module": None,
            })
        self.generic_visit(node)

    def visit_ImportFrom(self, node: ast.ImportFrom):
        module = node.module or ""
        for alias in node.names:
            self.imports.append({
                "name": alias.name,
                "alias": alias.asname,
                "from_module": module,
            })
        self.generic_visit(node)

    # ── Classes ───────────────────────────────────────────────────────────────

    def visit_ClassDef(self, node: ast.ClassDef):
        bases = []
        for base in node.bases:
            if isinstance(base, ast.Name):
                bases.append(base.id)
            elif isinstance(base, ast.Attribute):
                bases.append(f"{base.value.id if isinstance(base.value, ast.Name) else '?'}.{base.attr}")

        old_class = self._current_class
        self._current_class = node.name

        end_line = getattr(node, "end_lineno", node.lineno)
        self.classes.append({
            "name": node.name,
            "start_line": node.lineno,
            "end_line": end_line,
            "bases": bases,
            "methods": [],  # filled by function visitor
            "file_path": self.file_path,
        })

        self.generic_visit(node)
        self._current_class = old_class

    # ── Functions ─────────────────────────────────────────────────────────────

    def _visit_function(self, node: ast.FunctionDef | ast.AsyncFunctionDef):
        end_line = getattr(node, "end_lineno", node.lineno)
        params = [a.arg for a in node.args.args]

        # Collect calls inside this function
        calls: list[str] = []
        for child in ast.walk(node):
            if isinstance(child, ast.Call):
                name = _call_name(child.func)
                if name and name not in calls:
                    calls.append(name)

        func_info = {
            "name": node.name,
            "start_line": node.lineno,
            "end_line": end_line,
            "params": params,
            "calls": calls,
            "parent_class": self._current_class,
            "file_path": self.file_path,
            "source": _get_source_segment(self.source_lines, node.lineno, end_line),
        }
        self.functions.append(func_info)

        # Register as method on the current class
        if self._current_class:
            for cls in self.classes:
                if cls["name"] == self._current_class:
                    cls["methods"].append(node.name)

        self.generic_visit(node)

    visit_FunctionDef = _visit_function
    visit_AsyncFunctionDef = _visit_function


# ── Repository-level analysis ─────────────────────────────────────────────────

def analyze_repository(repo_path: str) -> dict[str, Any]:
    """
    Walk every .py file in repo_path and produce a structured result:
    {
      "files":     [...],
      "functions": [...],
      "classes":   [...],
      "imports":   [...],
      "graph":     {"nodes": [...], "edges": [...]}
    }
    """
    all_files: list[dict] = []
    all_functions: list[dict] = []
    all_classes: list[dict] = []
    all_imports: list[dict] = []

    # module_name -> list of exported symbol names
    module_exports: dict[str, list[str]] = {}

    # ── Pass 1: parse every file ──────────────────────────────────────────────
    for root, dirs, files in os.walk(repo_path):
        dirs[:] = [d for d in dirs if d not in IGNORED_DIRS]
        for fname in files:
            if not fname.endswith(".py"):
                continue
            full_path = os.path.join(root, fname)
            rel_path = os.path.relpath(full_path, repo_path)

            try:
                with open(full_path, "r", encoding="utf-8", errors="replace") as fh:
                    source = fh.read()
                lines = source.count("\n") + 1
            except Exception:
                continue

            analyzer = FileAnalyzer(rel_path, source)
            try:
                tree = ast.parse(source, filename=rel_path)
                analyzer.visit(tree)
            except SyntaxError:
                pass  # still record the file

            all_files.append({
                "file_path": rel_path,
                "file_name": fname,
                "language": "python",
                "total_lines": lines,
                "imports": analyzer.imports,
            })
            all_functions.extend(analyzer.functions)
            all_classes.extend(analyzer.classes)
            all_imports.extend(
                {**imp, "file_path": rel_path} for imp in analyzer.imports
            )

            module_exports[Path(rel_path).stem] = (
                [f["name"] for f in analyzer.functions]
                + [c["name"] for c in analyzer.classes]
            )

    # ── Pass 2: build import-name → module mapping ────────────────────────────
    # e.g. "from auth import login" => login → auth
    symbol_to_module: dict[str, str] = {}
    for imp in all_imports:
        mod = imp.get("from_module") or imp.get("name", "")
        sym = imp.get("name", "")
        alias = imp.get("alias") or sym
        if mod:
            symbol_to_module[alias] = mod.split(".")[-1]
            symbol_to_module[sym] = mod.split(".")[-1]

    # ── Pass 3: build graph ───────────────────────────────────────────────────
    nodes: list[dict] = []
    edges: list[dict] = []
    seen_nodes: set[str] = set()

    def add_node(node_id: str, name: str, file: str, ntype: str,
                 line: int, end_line: int = 0, metadata: dict | None = None):
        if node_id not in seen_nodes:
            seen_nodes.add(node_id)
            nodes.append({
                "id": node_id,
                "name": name,
                "file": file,
                "type": ntype,
                "line": line,
                "end_line": end_line,
                "metadata": metadata or {},
            })

    # File nodes
    for f in all_files:
        nid = _file_node_id(f["file_path"])
        add_node(nid, f["file_name"], f["file_path"], "file", 0, f["total_lines"])

    # Class nodes + CONTAINS edges
    for cls in all_classes:
        nid = _safe_node_id(cls["file_path"], cls["name"])
        add_node(nid, cls["name"], cls["file_path"], "class",
                 cls["start_line"], cls["end_line"],
                 {"bases": cls["bases"], "methods": cls["methods"]})
        file_nid = _file_node_id(cls["file_path"])
        edges.append({"source": file_nid, "target": nid,
                      "type": "contains", "confidence": "confirmed"})
        # Inheritance
        for base in cls["bases"]:
            base_module = symbol_to_module.get(base, "")
            if base_module and base_module in module_exports:
                target_nid = _safe_node_id(base_module + ".py", base)
                edges.append({"source": nid, "target": target_nid,
                               "type": "inherits", "confidence": "confirmed"})

    # Function nodes + CONTAINS edges
    for fn in all_functions:
        nid = _safe_node_id(fn["file_path"], fn["name"])
        parent_class = fn.get("parent_class")
        add_node(nid, fn["name"], fn["file_path"], "function",
                 fn["start_line"], fn["end_line"],
                 {"params": fn["params"], "parent_class": parent_class,
                  "source": fn.get("source", "")})

        if parent_class:
            container_nid = _safe_node_id(fn["file_path"], parent_class)
        else:
            container_nid = _file_node_id(fn["file_path"])
        edges.append({"source": container_nid, "target": nid,
                      "type": "contains", "confidence": "confirmed"})

        # Function CALL edges
        for called in fn.get("calls", []):
            # Try to resolve cross-file first
            called_module = symbol_to_module.get(called, "")
            if called_module and called_module in module_exports and called in module_exports[called_module]:
                # Find actual file
                for f2 in all_files:
                    if Path(f2["file_path"]).stem == called_module:
                        target_nid = _safe_node_id(f2["file_path"], called)
                        edges.append({"source": nid, "target": target_nid,
                                      "type": "calls", "confidence": "confirmed"})
                        break
            else:
                # Try same-file call
                fn_names_in_file = {f2["name"] for f2 in all_functions
                                    if f2["file_path"] == fn["file_path"]}
                if called in fn_names_in_file and called != fn["name"]:
                    target_nid = _safe_node_id(fn["file_path"], called)
                    edges.append({"source": nid, "target": target_nid,
                                  "type": "calls", "confidence": "confirmed"})
                elif called in {f2["name"] for f2 in all_functions if f2["file_path"] != fn["file_path"]}:
                    # Inferred: name matches but no import evidence
                    matches = [f2 for f2 in all_functions
                               if f2["name"] == called and f2["file_path"] != fn["file_path"]]
                    for m in matches[:1]:
                        target_nid = _safe_node_id(m["file_path"], called)
                        edges.append({"source": nid, "target": target_nid,
                                      "type": "calls", "confidence": "inferred"})

    # Import IMPORTS edges (file → file)
    for imp in all_imports:
        mod = imp.get("from_module") or imp.get("name", "")
        mod_stem = mod.split(".")[-1] if mod else ""
        if mod_stem and mod_stem in module_exports:
            src_file_nid = _file_node_id(imp["file_path"])
            # Find target file
            for f2 in all_files:
                if Path(f2["file_path"]).stem == mod_stem:
                    tgt_file_nid = _file_node_id(f2["file_path"])
                    if src_file_nid != tgt_file_nid:
                        edges.append({"source": src_file_nid, "target": tgt_file_nid,
                                      "type": "imports", "confidence": "confirmed"})
                    break

    # Deduplicate edges
    seen_edges: set[tuple] = set()
    deduped: list[dict] = []
    for e in edges:
        key = (e["source"], e["target"], e["type"])
        if key not in seen_edges:
            seen_edges.add(key)
            deduped.append(e)

    return {
        "files": all_files,
        "functions": all_functions,
        "classes": all_classes,
        "imports": all_imports,
        "graph": {"nodes": nodes, "edges": deduped},
    }
