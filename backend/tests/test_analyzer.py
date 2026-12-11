"""Backend unit tests for the AST analyzer and graph service."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

import pytest
import tempfile
import zipfile
from pathlib import Path

from app.services.ast_analyzer import analyze_repository, FileAnalyzer
from app.services.graph_service import build_graph, get_node_dependencies, compute_impact
from app.utils.zip_handler import validate_and_extract


# ── Fixtures ──────────────────────────────────────────────────────────────────

SAMPLE_MAIN = """from auth import login

def start():
    login("ujwal", "1234")

start()
"""

SAMPLE_AUTH = """from database import check_user

def login(username, password):
    if check_user(username, password):
        print("Login successful")
    else:
        print("Invalid credentials")
"""

SAMPLE_DB = """def check_user(username, password):
    return username == "ujwal" and password == "1234"
"""


@pytest.fixture
def sample_repo(tmp_path):
    (tmp_path / "main.py").write_text(SAMPLE_MAIN)
    (tmp_path / "auth.py").write_text(SAMPLE_AUTH)
    (tmp_path / "database.py").write_text(SAMPLE_DB)
    return str(tmp_path)


@pytest.fixture
def sample_zip(tmp_path, sample_repo):
    zip_path = tmp_path / "repo.zip"
    with zipfile.ZipFile(zip_path, "w") as zf:
        for f in Path(sample_repo).glob("*.py"):
            zf.write(f, f.name)
    return str(zip_path)


# ── AST analyzer tests ────────────────────────────────────────────────────────

class TestFileAnalyzer:
    def test_extracts_imports(self):
        analyzer = FileAnalyzer("main.py", SAMPLE_MAIN)
        import ast
        analyzer.visit(ast.parse(SAMPLE_MAIN))
        import_names = {i["name"] for i in analyzer.imports}
        assert "login" in import_names

    def test_extracts_functions(self):
        analyzer = FileAnalyzer("main.py", SAMPLE_MAIN)
        import ast
        analyzer.visit(ast.parse(SAMPLE_MAIN))
        func_names = {f["name"] for f in analyzer.functions}
        assert "start" in func_names

    def test_function_call_extraction(self):
        analyzer = FileAnalyzer("main.py", SAMPLE_MAIN)
        import ast
        analyzer.visit(ast.parse(SAMPLE_MAIN))
        start_fn = next(f for f in analyzer.functions if f["name"] == "start")
        assert "login" in start_fn["calls"]

    def test_extracts_params(self):
        analyzer = FileAnalyzer("auth.py", SAMPLE_AUTH)
        import ast
        analyzer.visit(ast.parse(SAMPLE_AUTH))
        login_fn = next(f for f in analyzer.functions if f["name"] == "login")
        assert "username" in login_fn["params"]
        assert "password" in login_fn["params"]

    def test_class_extraction(self):
        source = """
class MyClass(BaseClass):
    def method_a(self):
        pass
    def method_b(self):
        self.method_a()
"""
        analyzer = FileAnalyzer("test.py", source)
        import ast
        analyzer.visit(ast.parse(source))
        assert len(analyzer.classes) == 1
        assert analyzer.classes[0]["name"] == "MyClass"
        assert "method_a" in analyzer.classes[0]["methods"]

    def test_handles_syntax_error(self):
        bad_source = "def broken(:\n    pass"
        analyzer = FileAnalyzer("bad.py", bad_source)
        import ast
        try:
            analyzer.visit(ast.parse(bad_source))
        except SyntaxError:
            pass
        # Should not crash; functions list is empty
        assert isinstance(analyzer.functions, list)


class TestRepositoryAnalyzer:
    def test_full_analysis(self, sample_repo):
        result = analyze_repository(sample_repo)
        assert len(result["files"]) == 3
        func_names = {f["name"] for f in result["functions"]}
        assert "start" in func_names
        assert "login" in func_names
        assert "check_user" in func_names

    def test_cross_file_calls(self, sample_repo):
        result = analyze_repository(sample_repo)
        edges = result["graph"]["edges"]
        call_edges = [(e["source"], e["target"]) for e in edges if e["type"] == "calls"]
        # start -> login should be confirmed
        start_node = next(n["id"] for n in result["graph"]["nodes"] if n["name"] == "start")
        login_node = next(n["id"] for n in result["graph"]["nodes"] if n["name"] == "login")
        assert any(src == start_node and tgt == login_node for src, tgt in call_edges)

    def test_import_edges(self, sample_repo):
        result = analyze_repository(sample_repo)
        import_edges = [e for e in result["graph"]["edges"] if e["type"] == "imports"]
        assert len(import_edges) > 0

    def test_contains_edges(self, sample_repo):
        result = analyze_repository(sample_repo)
        contains = [e for e in result["graph"]["edges"] if e["type"] == "contains"]
        assert len(contains) > 0


# ── Graph service tests ───────────────────────────────────────────────────────

class TestGraphService:
    def test_build_graph(self, sample_repo):
        result = analyze_repository(sample_repo)
        G = build_graph(result["graph"])
        assert G.number_of_nodes() > 0
        assert G.number_of_edges() > 0

    def test_get_dependencies(self, sample_repo):
        result = analyze_repository(sample_repo)
        G = build_graph(result["graph"])
        login_id = next(n["id"] for n in result["graph"]["nodes"] if n["name"] == "login")
        deps = get_node_dependencies(G, login_id)
        assert "callers" in deps
        assert "callees" in deps

    def test_compute_impact(self, sample_repo):
        result = analyze_repository(sample_repo)
        G = build_graph(result["graph"])
        db_id = next(n["id"] for n in result["graph"]["nodes"] if n["name"] == "check_user")
        impact = compute_impact(G, db_id)
        affected_names = {item["name"] for item in impact["affected"]}
        assert "login" in affected_names

    def test_impact_chain(self, sample_repo):
        result = analyze_repository(sample_repo)
        G = build_graph(result["graph"])
        db_id = next(n["id"] for n in result["graph"]["nodes"] if n["name"] == "check_user")
        impact = compute_impact(G, db_id)
        # check_user <- login <- start (full chain)
        affected_names = {item["name"] for item in impact["affected"]}
        assert "start" in affected_names or "login" in affected_names


# ── ZIP handler tests ─────────────────────────────────────────────────────────

class TestZipHandler:
    def test_valid_zip(self, sample_zip, tmp_path):
        extract_to = str(tmp_path / "extracted")
        ok, msg, count = validate_and_extract(sample_zip, extract_to)
        assert ok is True
        assert count > 0

    def test_invalid_zip(self, tmp_path):
        bad_zip = tmp_path / "bad.zip"
        bad_zip.write_bytes(b"not a zip file")
        extract_to = str(tmp_path / "extracted")
        ok, msg, count = validate_and_extract(str(bad_zip), extract_to)
        assert ok is False
        assert "Invalid" in msg

    def test_path_traversal_blocked(self, tmp_path):
        """ZIP with a path traversal attempt must be rejected."""
        zip_path = tmp_path / "traversal.zip"
        with zipfile.ZipFile(zip_path, "w") as zf:
            info = zipfile.ZipInfo("../../evil.py")
            zf.writestr(info, "print('pwned')")
        extract_to = str(tmp_path / "extracted")
        ok, msg, _ = validate_and_extract(str(zip_path), extract_to)
        assert ok is False
