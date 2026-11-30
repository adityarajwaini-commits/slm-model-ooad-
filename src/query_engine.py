"""
Scholar AI - RAG Query Engine
Phase 4, Step 2 (Part 2)

Accepts a student question, retrieves relevant chunks from ChromaDB,
augments with context, queries Qwen 2.5 3B, and returns structured JSON.
"""

import json
import time
import urllib.request
import urllib.error

# ─────────────────────────── Configuration ─────────────────────────────────

OLLAMA_BASE       = "http://localhost:11434"
CHROMADB_BASE     = "http://localhost:8000"
COLLECTION_NAME   = "scholar_textbook_oomd"
EMBED_MODEL       = "nomic-embed-text"
GENERATE_MODEL    = "qwen2.5:3b"
TOP_K             = 5          # number of chunks to retrieve
MIN_DISTANCE      = 1.2        # cosine distance threshold (lower = more similar)
MAX_CONTEXT_CHARS = 4500       # max total context chars sent to LLM
TIMEOUT_EMBED     = 30
TIMEOUT_GENERATE  = 120

_cached_col_id = None

def get_collection_id() -> str:
    """Dynamically resolves ChromaDB collection ID by name."""
    global _cached_col_id
    if _cached_col_id:
        return _cached_col_id
    try:
        url = f"{CHROMADB_BASE}/api/v1/collections?tenant=default_tenant&database=default_database"
        cols = _get(url)
        for c in cols:
            if c.get("name") == COLLECTION_NAME:
                _cached_col_id = c["id"]
                return _cached_col_id
    except Exception:
        pass
    return "cba21ec9-3d2d-4edb-b9dd-b49d8d6cac16"

# ───────────────────────────── Helpers ─────────────────────────────────────

def _post(url: str, payload: dict, timeout: int = 30) -> dict:
    """POST JSON to url, return parsed response dict."""
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _get(url: str, timeout: int = 15) -> dict:
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


# ─────────────────────────── Core Functions ────────────────────────────────

def embed_query(question: str) -> list:
    """Generate a 768-dim embedding for the question using nomic-embed-text."""
    result = _post(
        f"{OLLAMA_BASE}/api/embed",
        {"model": EMBED_MODEL, "input": [question]},
        timeout=TIMEOUT_EMBED,
    )
    embeddings = result.get("embeddings", [])
    if not embeddings:
        raise ValueError("Ollama returned no embeddings for the query.")
    return embeddings[0]


def retrieve_chunks(query_embedding: list, top_k: int = TOP_K) -> list:
    """
    Query ChromaDB for the top-k most similar chunks.
    Returns list of dicts: {text, book_page, pdf_page, chunk_idx, distance}
    """
    payload = {
        "query_embeddings": [query_embedding],
        "n_results": top_k,
        "include": ["documents", "metadatas", "distances"],
    }
    col_id = get_collection_id()
    url = f"{CHROMADB_BASE}/api/v1/collections/{col_id}/query"
    result = _post(url, payload, timeout=20)

    documents  = result.get("documents",  [[]])[0]
    metadatas  = result.get("metadatas",  [[]])[0]
    distances  = result.get("distances",  [[]])[0]

    chunks = []
    for doc, meta, dist in zip(documents, metadatas, distances):
        chunks.append({
            "text":      doc,
            "book_page": meta.get("book_page", "?"),
            "pdf_page":  meta.get("pdf_page",  "?"),
            "chunk_idx": meta.get("chunk_idx", 0),
            "chapter":   meta.get("chapter", ""),
            "section":   meta.get("section", ""),
            "distance":  round(dist, 4),
        })
    return chunks


def build_prompt(question: str, chunks: list) -> str:
    """
    Build an augmented prompt for the LLM.
    Includes retrieved context with page citations.
    """
    context_parts = []
    total_chars = 0
    for c in chunks:
        snippet = c["text"].strip()
        if total_chars + len(snippet) > MAX_CONTEXT_CHARS:
            # truncate remaining space
            space_left = MAX_CONTEXT_CHARS - total_chars
            if space_left > 100:
                snippet = snippet[:space_left]
            else:
                break
        ch_info = f" ({c['chapter']})" if c.get('chapter') and c['chapter'] != 'General' else ""
        label = f"[Page {c['book_page']}{ch_info}]" if c["book_page"] != "?" else "[Front matter]"
        context_parts.append(f"{label}\n{snippet}")
        total_chars += len(snippet)
        if total_chars >= MAX_CONTEXT_CHARS:
            break
        total_chars += len(snippet)
        if total_chars >= MAX_CONTEXT_CHARS:
            break

    context_block = "\n\n".join(context_parts)

    prompt = f"""You are Scholar AI, an accurate and helpful academic assistant for the textbook "Object-Oriented Modeling and Design with UML" (Blaha & Rumbaugh, 2nd Edition).

INSTRUCTIONS:
1. Answer the student's question directly and ONLY based on the provided textbook excerpts below. Do not use outside knowledge.
2. If the excerpts contain relevant concepts or definitions, synthesize a clear, student-friendly answer and cite the page numbers in brackets, e.g. [Page 68].
3. If the textbook excerpts do not mention or explain the topic, reply exactly: "I could not find this in the textbook."
4. Be concise and keep your response under 200 words.

--- TEXTBOOK EXCERPTS ---
{context_block}
--- END EXCERPTS ---

Student question: {question}

Answer (cite page numbers):"""
    return prompt


def generate_answer(prompt: str) -> tuple:
    """
    Call Qwen 2.5 3B via Ollama /api/generate.
    Returns (answer_text, tokens_per_second, total_duration_ms).
    """
    t0 = time.time()
    payload = {
        "model":  GENERATE_MODEL,
        "prompt": prompt,
        "stream": False,
        "options": {
            "temperature": 0.1,
            "top_p": 0.9,
            "num_predict": 512,
        },
    }
    result = _post(f"{OLLAMA_BASE}/api/generate", payload, timeout=TIMEOUT_GENERATE)
    elapsed_ms = round((time.time() - t0) * 1000)

    answer = result.get("response", "").strip()
    total_dur = result.get("total_duration", 0)  # nanoseconds
    eval_count = result.get("eval_count", 0)
    eval_dur = result.get("eval_duration", 1)
    tps = round(eval_count / (eval_dur / 1e9), 2) if eval_dur > 0 else 0

    return answer, tps, elapsed_ms


# ─────────────────────────── Main Query Function ───────────────────────────

def query(question: str, top_k: int = TOP_K) -> dict:
    """
    Full RAG pipeline: embed → retrieve → augment → generate.

    Returns structured dict:
    {
      "question":    str,
      "answer":      str,
      "not_found":   bool,
      "sources":     [{book_page, excerpt, distance}],
      "latency_ms":  {embed, retrieve, generate, total},
      "model":       str,
    }
    """
    t_start = time.time()

    # 1. Embed query
    t0 = time.time()
    try:
        query_embedding = embed_query(question)
    except Exception as e:
        return {"error": f"Embedding failed: {e}", "question": question}
    embed_ms = round((time.time() - t0) * 1000)

    # 2. Retrieve chunks
    t0 = time.time()
    try:
        chunks = retrieve_chunks(query_embedding, top_k=top_k)
    except Exception as e:
        return {"error": f"Retrieval failed: {e}", "question": question}
    retrieve_ms = round((time.time() - t0) * 1000)

    # 3. Build prompt
    prompt = build_prompt(question, chunks)

    # 4. Generate answer
    t0 = time.time()
    try:
        answer, tps, generate_ms = generate_answer(prompt)
    except Exception as e:
        return {"error": f"Generation failed: {e}", "question": question}

    total_ms = round((time.time() - t_start) * 1000)

    # 5. Determine not_found
    not_found_phrases = [
        "could not find",
        "not found in the textbook",
        "not in the textbook",
        "not covered in",
        "no information",
    ]
    not_found = any(p in answer.lower() for p in not_found_phrases)

    # 6. Build sources list (top 3 for citation)
    sources = []
    for c in chunks[:3]:
        sources.append({
            "book_page":       c["book_page"],
            "chapter":         c.get("chapter", ""),
            "document":        "Object-Oriented Modeling and Design with UML",
            "excerpt":         c["text"][:250].strip() + ("…" if len(c["text"]) > 250 else ""),
            "distance":        c["distance"],
            "relevance_score": round(1 - c["distance"], 4),
        })

    return {
        "question":   question,
        "answer":     answer,
        "not_found":  not_found,
        "sources":    sources,
        "latency_ms": {
            "embed":    embed_ms,
            "retrieve": retrieve_ms,
            "generate": generate_ms,
            "total":    total_ms,
        },
        "tokens_per_sec": tps,
        "model":          GENERATE_MODEL,
        "embed_model":    EMBED_MODEL,
        "chunks_retrieved": len(chunks),
    }


# ───────────────────────────── CLI interface ───────────────────────────────

if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1:
        q = " ".join(sys.argv[1:])
    else:
        q = input("Ask a question: ").strip()

    print(f"\n🔍 Question: {q}\n")
    result = query(q)
    if "error" in result:
        print(f"❌ Error: {result['error']}")
    else:
        print(f"📖 Answer:\n{result['answer']}\n")
        print(f"📄 Sources:")
        for s in result["sources"]:
            print(f"  Page {s['book_page']} (dist={s['distance']}): {s['excerpt'][:100]}…")
        lat = result["latency_ms"]
        print(f"\n⏱  Latency — embed: {lat['embed']}ms | retrieve: {lat['retrieve']}ms | generate: {lat['generate']}ms | total: {lat['total']}ms")
        print(f"🚀 Tokens/sec: {result['tokens_per_sec']}")
        print(f"❓ Not found: {result['not_found']}")
