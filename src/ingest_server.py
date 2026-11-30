"""
Scholar AI - Local Ingestion & Vector Service
Provides local HTTP endpoints for n8n orchestration.
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import urllib.request
import threading
import sys
import os

# Import ingestion engine
sys.path.append(os.path.dirname(__file__))
from ingest_engine import run_ingestion, COLLECTION_NAME, CHROMA_URL, OLLAMA_URL, EMBEDDING_MODEL

class IngestHandler(BaseHTTPRequestHandler):
    def _send_json(self, status_code, data):
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(data).encode('utf-8'))

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_GET(self):
        if self.path == '/health':
            self._send_json(200, {
                "status": "healthy",
                "service": "scholar-ingest-orchestrator",
                "ollama": OLLAMA_URL,
                "chromadb": CHROMA_URL
            })
        elif self.path == '/stats':
            try:
                # Query ChromaDB collection count
                req = urllib.request.Request(f"{CHROMA_URL}/api/v1/collections")
                with urllib.request.urlopen(req) as resp:
                    cols = json.loads(resp.read().decode('utf-8'))
                    target_col = next((c for c in cols if c.get('name') == COLLECTION_NAME), None)
                    if target_col:
                        col_id = target_col['id']
                        cnt_req = urllib.request.Request(f"{CHROMA_URL}/api/v1/collections/{col_id}/count")
                        with urllib.request.urlopen(cnt_req) as cnt_resp:
                            count = json.loads(cnt_resp.read().decode('utf-8'))
                        self._send_json(200, {
                            "collection": COLLECTION_NAME,
                            "id": col_id,
                            "total_chunks": count
                        })
                    else:
                        self._send_json(200, {"collection": COLLECTION_NAME, "total_chunks": 0, "status": "not_created"})
            except Exception as e:
                self._send_json(500, {"error": str(e)})
        else:
            self._send_json(404, {"error": "Not Found"})

    def do_POST(self):
        content_len = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_len).decode('utf-8')
        data = json.loads(body) if body else {}

        if self.path == '/ingest':
            start_page = data.get("start_page", 1)
            end_page = data.get("end_page", None)
            resume = data.get("resume", True)
            try:
                result = run_ingestion(start_page=start_page, end_page=end_page, resume=resume)
                self._send_json(200, result)
            except Exception as e:
                self._send_json(500, {"status": "error", "message": str(e)})
                
        elif self.path == '/query':
            query_text = data.get("query", "")
            n_results = data.get("n_results", 4)
            if not query_text:
                self._send_json(400, {"error": "Query text required"})
                return
            try:
                # 1. Embed query
                embed_payload = json.dumps({"model": EMBEDDING_MODEL, "prompt": query_text}).encode('utf-8')
                req = urllib.request.Request(f"{OLLAMA_URL}/api/embeddings", data=embed_payload, headers={"Content-Type": "application/json"})
                with urllib.request.urlopen(req) as resp:
                    query_emb = json.loads(resp.read().decode('utf-8'))["embedding"]

                # 2. Query Chroma
                req = urllib.request.Request(f"{CHROMA_URL}/api/v1/collections")
                with urllib.request.urlopen(req) as resp:
                    cols = json.loads(resp.read().decode('utf-8'))
                    target_col = next((c for c in cols if c.get('name') == COLLECTION_NAME), None)
                    if not target_col:
                        self._send_json(404, {"error": "Collection not found"})
                        return
                    col_id = target_col['id']

                query_col_payload = json.dumps({
                    "query_embeddings": [query_emb],
                    "n_results": n_results
                }).encode('utf-8')
                req = urllib.request.Request(f"{CHROMA_URL}/api/v1/collections/{col_id}/query", data=query_col_payload, headers={"Content-Type": "application/json"})
                with urllib.request.urlopen(req) as resp:
                    res = json.loads(resp.read().decode('utf-8'))
                    
                chunks = []
                for i in range(len(res["documents"][0])):
                    chunks.append({
                        "id": res["ids"][0][i],
                        "text": res["documents"][0][i],
                        "metadata": res["metadatas"][0][i],
                        "distance": res["distances"][0][i] if "distances" in res else None
                    })
                self._send_json(200, {"query": query_text, "results": chunks})
            except Exception as e:
                self._send_json(500, {"error": str(e)})
        else:
            self._send_json(404, {"error": "Not Found"})

def run_server(port=5005):
    server = HTTPServer(('0.0.0.0', port), IngestHandler)
    print(f"Scholar AI Ingest Server running on http://0.0.0.0:{port}", flush=True)
    server.serve_forever()

if __name__ == '__main__':
    run_server()
