"""Quick backend verification script."""
import sys
sys.path.insert(0, "backend")

# Test imports
from app.main import app
from app.services.ast_analyzer import analyze_repository
from app.services.graph_service import build_graph, compute_impact
from app.services.repository_service import build_file_tree
from fastapi.testclient import TestClient

# Test API
client = TestClient(app)
response = client.get("/")
assert response.status_code == 200, f"Backend root check failed: {response.text}"
assert "CODERED" in response.json()["message"], "Unexpected message"

# Test AST analyzer on sample repo
analysis = analyze_repository("sample-repository")
assert len(analysis["files"]) == 5, f"Expected 5 files, got {len(analysis['files'])}"
func_names = {f["name"] for f in analysis["functions"]}
assert "start" in func_names, "Missing start function"
assert "login" in func_names, "Missing login function"
assert "check_user" in func_names, "Missing check_user function"

# Test graph building
G = build_graph(analysis["graph"])
assert G.number_of_nodes() > 0, "Graph has no nodes"
assert G.number_of_edges() > 0, "Graph has no edges"

# Test impact analysis
check_user_id = next(n["id"] for n in analysis["graph"]["nodes"] if n["name"] == "check_user")
impact = compute_impact(G, check_user_id)
affected_names = {item["name"] for item in impact["affected"]}
assert "login" in affected_names or "start" in affected_names, "Impact analysis incomplete"

# Test file tree
tree = build_file_tree("sample-repository")
assert len(tree) > 0, "File tree is empty"

print("[PASS] Backend verification PASSED")
print(f"   - {len(analysis['files'])} files analyzed")
print(f"   - {len(analysis['functions'])} functions found")
print(f"   - {len(analysis['classes'])} classes found")
print(f"   - {G.number_of_nodes()} graph nodes")
print(f"   - {G.number_of_edges()} graph edges")
print(f"   - Impact analysis: {len(impact['affected'])} affected nodes")
