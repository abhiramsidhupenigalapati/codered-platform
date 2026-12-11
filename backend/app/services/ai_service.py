"""
AI service: routes questions through an LLM or falls back to rule-based answers.
Context is built from the actual graph + source snippets – never invented.
"""
import json
import re
import os
from typing import Any
from app.config import settings


# ── Context builder ───────────────────────────────────────────────────────────

def build_context(question: str, graph_data: dict, source_snippets: list[dict]) -> str:
    nodes_summary = "\n".join(
        f"- [{n['type']}] {n['name']} in {n['file']} (line {n['line']})"
        for n in graph_data.get("nodes", [])[:60]
    )
    edges_summary = "\n".join(
        f"- {e['source']} --[{e['type']}]--> {e['target']} ({e.get('confidence','?')})"
        for e in graph_data.get("edges", [])[:60]
    )
    snippets_text = ""
    for s in source_snippets[:5]:
        snippets_text += f"\n### {s['file']} (lines {s['start']}-{s['end']})\n```python\n{s['code']}\n```\n"

    return f"""You are an expert code analyst. Answer based ONLY on the provided graph and source snippets.
Never invent dependencies. Mark uncertainty explicitly.

## Graph Nodes
{nodes_summary}

## Graph Edges
{edges_summary}

## Relevant Source Code
{snippets_text}

## Question
{question}

Provide a clear, concise answer with specific file names and line numbers where relevant.
"""


# ── Rule-based fallback ───────────────────────────────────────────────────────

def rule_based_answer(question: str, graph_data: dict, source_snippets: list[dict]) -> dict:
    q = question.lower()
    nodes = graph_data.get("nodes", [])
    edges = graph_data.get("edges", [])

    references = []
    highlight = []
    answer_parts = []

    # Find mentioned identifiers
    mentioned = []
    for node in nodes:
        if node["name"].lower() in q or node["name"].lower().replace("_", " ") in q:
            mentioned.append(node)

    if not mentioned and source_snippets:
        answer_parts.append("Here is what I found based on the analyzed codebase:\n")

    # Architecture overview
    if any(w in q for w in ["architecture", "overview", "structure", "explain the project"]):
        files = [n for n in nodes if n["type"] == "file"]
        funcs = [n for n in nodes if n["type"] == "function"]
        classes = [n for n in nodes if n["type"] == "class"]
        answer_parts.append(
            f"**Project Architecture**\n\n"
            f"The repository contains {len(files)} file(s), {len(funcs)} function(s), "
            f"and {len(classes)} class(es).\n\n"
        )
        if files:
            answer_parts.append("**Files:**\n" + "\n".join(f"- `{n['file']}`" for n in files) + "\n\n")
        highlight = [n["id"] for n in files]

    # Callers / dependencies
    elif any(w in q for w in ["depend", "caller", "who calls", "which functions call"]):
        for node in mentioned:
            callers = [e["source"] for e in edges
                       if e["target"] == node["id"] and e["type"] == "calls"]
            if callers:
                answer_parts.append(
                    f"`{node['name']}` in `{node['file']}` is called by: "
                    + ", ".join(f"`{c}`" for c in callers) + "\n"
                )
                highlight = callers + [node["id"]]
                references.append({"file": node["file"], "line": node["line"], "name": node["name"]})
            else:
                answer_parts.append(f"No confirmed callers found for `{node['name']}`.\n")

    # Impact
    elif any(w in q for w in ["impact", "break", "modify", "change", "affect"]):
        for node in mentioned:
            callers = [e["source"] for e in edges if e["target"] == node["id"]]
            if callers:
                answer_parts.append(
                    f"Modifying `{node['name']}` in `{node['file']}` could affect: "
                    + ", ".join(f"`{c}`" for c in callers) + "\n\n"
                    + "_These are potential impacts based on static analysis only._\n"
                )
                highlight = [node["id"]] + callers
            else:
                answer_parts.append(f"No direct callers detected for `{node['name']}`. Modifying it may have local scope only.\n")

    # Explain a function
    elif any(w in q for w in ["explain", "what does", "how does", "what is"]):
        for node in mentioned:
            snippet = next((s for s in source_snippets if node["name"] in s.get("code", "")), None)
            callees = [e["target"] for e in edges
                       if e["source"] == node["id"] and e["type"] == "calls"]
            callers = [e["source"] for e in edges
                       if e["target"] == node["id"] and e["type"] == "calls"]
            answer_parts.append(
                f"**`{node['name']}`** (defined in `{node['file']}`, line {node['line']})\n\n"
            )
            if callees:
                answer_parts.append(f"It calls: " + ", ".join(f"`{c}`" for c in callees) + "\n")
            if callers:
                answer_parts.append(f"It is called by: " + ", ".join(f"`{c}`" for c in callers) + "\n")
            if snippet:
                answer_parts.append(f"\n```python\n{snippet['code'][:500]}\n```\n")
            highlight = [node["id"]] + callees
            references.append({"file": node["file"], "line": node["line"], "name": node["name"]})

    # Execution flow
    elif any(w in q for w in ["flow", "execution", "login", "process", "workflow", "sequence"]):
        for node in mentioned:
            callees = []
            visited = set()
            queue = [node["id"]]
            while queue:
                curr = queue.pop(0)
                if curr in visited:
                    continue
                visited.add(curr)
                for e in edges:
                    if e["source"] == curr and e["type"] == "calls" and e["target"] not in visited:
                        callees.append(e["target"])
                        queue.append(e["target"])
            answer_parts.append(
                f"**Execution flow starting from `{node['name']}`:**\n\n"
                + f"`{node['name']}` → " + " → ".join(f"`{c.split('.')[-1]}`" for c in callees[:8])
                + "\n\n_Static approximation only. Not a runtime trace._\n"
            )
            highlight = [node["id"]] + callees[:8]

    if not answer_parts:
        # Generic
        if mentioned:
            node = mentioned[0]
            callees = [e["target"] for e in edges if e["source"] == node["id"]]
            callers = [e["source"] for e in edges if e["target"] == node["id"]]
            answer_parts.append(
                f"**`{node['name']}`** is a {node['type']} in `{node['file']}` (line {node['line']}).\n"
            )
            if callees:
                answer_parts.append("Calls: " + ", ".join(f"`{c}`" for c in callees[:5]) + "\n")
            if callers:
                answer_parts.append("Called by: " + ", ".join(f"`{c}`" for c in callers[:5]) + "\n")
            highlight = [node["id"]]
            references.append({"file": node["file"], "line": node["line"], "name": node["name"]})
        else:
            answer_parts.append(
                "I could not find specific graph evidence to answer this question. "
                "Try asking about a specific function or file name from the analyzed repository."
            )

    return {
        "answer": "".join(answer_parts),
        "references": references,
        "highlight_nodes": highlight,
        "mode": "rule_based",
    }


# ── LLM calls ─────────────────────────────────────────────────────────────────

async def _call_openai(prompt: str) -> str:
    try:
        import openai
        client = openai.AsyncOpenAI(api_key=settings.openai_api_key)
        resp = await client.chat.completions.create(
            model=settings.openai_model,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1024,
        )
        return resp.choices[0].message.content or ""
    except Exception as e:
        raise RuntimeError(f"OpenAI error: {e}")


async def _call_anthropic(prompt: str) -> str:
    try:
        import anthropic
        client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key)
        resp = await client.messages.create(
            model=settings.anthropic_model,
            max_tokens=1024,
            messages=[{"role": "user", "content": prompt}],
        )
        return resp.content[0].text
    except Exception as e:
        raise RuntimeError(f"Anthropic error: {e}")


async def _call_groq(prompt: str) -> str:
    try:
        from groq import AsyncGroq
        client = AsyncGroq(api_key=settings.groq_api_key)
        resp = await client.chat.completions.create(
            model=settings.groq_model,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=1024,
        )
        return resp.choices[0].message.content or ""
    except Exception as e:
        raise RuntimeError(f"Groq error: {e}")


# ── Public interface ──────────────────────────────────────────────────────────

async def answer_question(
    question: str,
    graph_data: dict,
    source_snippets: list[dict],
) -> dict:
    """Route through LLM if configured, else rule_based."""
    provider = settings.ai_provider.lower()

    if provider == "rule_based":
        return rule_based_answer(question, graph_data, source_snippets)

    prompt = build_context(question, graph_data, source_snippets)

    try:
        if provider == "openai" and settings.openai_api_key:
            text = await _call_openai(prompt)
        elif provider == "anthropic" and settings.anthropic_api_key:
            text = await _call_anthropic(prompt)
        elif provider == "groq" and settings.groq_api_key:
            text = await _call_groq(prompt)
        else:
            return rule_based_answer(question, graph_data, source_snippets)

        # Extract highlight hints from AI response (mentions of function names)
        highlight = []
        for node in graph_data.get("nodes", []):
            if f"`{node['name']}`" in text or node["name"] in text:
                highlight.append(node["id"])

        return {
            "answer": text,
            "references": [],
            "highlight_nodes": highlight[:10],
            "mode": "ai",
        }
    except Exception:
        # Fall back gracefully
        result = rule_based_answer(question, graph_data, source_snippets)
        result["answer"] = (
            "⚠️ AI service unavailable – using rule-based analysis.\n\n" + result["answer"]
        )
        return result
