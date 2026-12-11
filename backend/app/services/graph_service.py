"""
Builds and queries a NetworkX directed graph from analysis results.
"""
import networkx as nx
from typing import Any


def build_graph(graph_data: dict) -> nx.DiGraph:
    G = nx.DiGraph()
    for node in graph_data["nodes"]:
        G.add_node(node["id"], **node)
    for edge in graph_data["edges"]:
        G.add_edge(edge["source"], edge["target"],
                   type=edge["type"], confidence=edge.get("confidence", "confirmed"))
    return G


def get_node_dependencies(G: nx.DiGraph, node_id: str) -> dict[str, Any]:
    """Return callers (predecessors) and callees (successors) for a node."""
    if node_id not in G:
        return {"callers": [], "callees": []}

    callers = []
    for pred in G.predecessors(node_id):
        edge_data = G.edges[pred, node_id]
        if edge_data.get("type") in ("calls", "imports", "depends_on"):
            callers.append({"id": pred, **G.nodes[pred],
                             "edge_type": edge_data.get("type"),
                             "confidence": edge_data.get("confidence", "confirmed")})

    callees = []
    for succ in G.successors(node_id):
        edge_data = G.edges[node_id, succ]
        if edge_data.get("type") in ("calls", "imports", "depends_on"):
            callees.append({"id": succ, **G.nodes[succ],
                             "edge_type": edge_data.get("type"),
                             "confidence": edge_data.get("confidence", "confirmed")})

    return {"callers": callers, "callees": callees}


def compute_impact(G: nx.DiGraph, node_id: str) -> dict[str, Any]:
    """
    Reverse-BFS from node_id: find everything that transitively depends on it.
    Returns impact items with their depth and dependency path.
    """
    if node_id not in G:
        return {"affected": [], "affected_files": []}

    # Reverse graph for upstream traversal
    R = G.reverse(copy=True)

    affected: list[dict] = []
    visited: set[str] = set()
    queue: list[tuple[str, int, list[str]]] = [(node_id, 0, [node_id])]

    while queue:
        current, depth, path = queue.pop(0)
        for pred in R.successors(current):
            if pred in visited:
                continue
            visited.add(pred)
            edge_data = G.edges.get((pred, current), {})
            node_data = G.nodes.get(pred, {})
            confidence = edge_data.get("confidence", "confirmed")
            affected.append({
                "node_id": pred,
                "name": node_data.get("name", pred),
                "file": node_data.get("file", ""),
                "type": node_data.get("type", "unknown"),
                "depth": depth + 1,
                "path": path + [pred],
                "confidence": confidence,
            })
            queue.append((pred, depth + 1, path + [pred]))

    affected_files = list({item["file"] for item in affected if item["file"]})
    return {"affected": affected, "affected_files": affected_files}


def generate_execution_flow(G: nx.DiGraph, node_id: str, max_depth: int = 6) -> dict:
    """
    BFS forward from node_id to build a call-tree for execution flow.
    """
    if node_id not in G:
        return {"id": node_id, "label": node_id, "type": "start", "children": []}

    node_data = G.nodes.get(node_id, {})

    def build_tree(nid: str, depth: int, visited: set[str]) -> dict:
        nd = G.nodes.get(nid, {})
        step: dict = {
            "id": nid,
            "label": nd.get("name", nid),
            "type": "start" if depth == 0 else "call",
            "file": nd.get("file", ""),
            "line": nd.get("line", 0),
            "children": [],
        }
        if depth >= max_depth:
            return step
        for succ in G.successors(nid):
            ed = G.edges[nid, succ]
            if ed.get("type") != "calls":
                continue
            if succ in visited:
                step["children"].append({
                    "id": succ,
                    "label": G.nodes.get(succ, {}).get("name", succ) + " (recursive)",
                    "type": "call",
                    "file": G.nodes.get(succ, {}).get("file", ""),
                    "line": G.nodes.get(succ, {}).get("line", 0),
                    "children": [],
                })
                continue
            step["children"].append(build_tree(succ, depth + 1, visited | {succ}))
        return step

    return build_tree(node_id, 0, {node_id})
