"""
Scholar AI - RAG Query Server
Wraps query_engine.py and exposes HTTP endpoints for n8n.

Endpoints:
  GET  /health        → {"status": "healthy", ...}
  POST /query         → Full RAG pipeline (embed+retrieve+generate)
                        Body: {"question": str, "top_k": int (optional)}
  POST /retrieve      → Embedding+retrieval only (no LLM)
                        Body: {"question": str, "top_k": int (optional)}

Runs on port 5006.
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import sys
import os

sys.path.append(os.path.dirname(__file__))
import query_engine as qe

PORT = 5006


class QueryHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        # Only log errors, not every request
        if args and str(args[1]) not in ("200", "204"):
            super().log_message(format, *args)

    def _send_json(self, status: int, data: dict):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            self._send_json(200, {
                "status":  "healthy",
                "service": "scholar-query-server",
                "port":    PORT,
                "models": {
                    "embed":    qe.EMBED_MODEL,
                    "generate": qe.GENERATE_MODEL,
                },
                "collection": qe.get_collection_id(),
                "collection_name": qe.COLLECTION_NAME,
            })
        else:
            self._send_json(404, {"error": "Not found"})

    def _read_body(self) -> dict:
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length).decode("utf-8") if length else "{}"
        try:
            return json.loads(raw)
        except Exception:
            return {}

    def do_POST(self):
        body = self._read_body()

        if self.path == "/query":
            question = body.get("question", "").strip()
            top_k    = int(body.get("top_k", qe.TOP_K))
            if not question:
                self._send_json(400, {"error": "Field 'question' is required"})
                return
            try:
                result = qe.query(question, top_k=top_k)
                self._send_json(200, result)
            except Exception as e:
                self._send_json(500, {"error": str(e), "question": question})

        elif self.path == "/retrieve":
            question = body.get("question", "").strip()
            top_k    = int(body.get("top_k", qe.TOP_K))
            if not question:
                self._send_json(400, {"error": "Field 'question' is required"})
                return
            try:
                embedding = qe.embed_query(question)
                chunks    = qe.retrieve_chunks(embedding, top_k=top_k)
                self._send_json(200, {"question": question, "chunks": chunks})
            except Exception as e:
                self._send_json(500, {"error": str(e)})

        else:
            self._send_json(404, {"error": "Not found"})


def run():
    server = HTTPServer(("0.0.0.0", PORT), QueryHandler)
    print(f"Scholar AI Query Server running on http://0.0.0.0:{PORT}", flush=True)
    print(f"  Embed model : {qe.EMBED_MODEL}", flush=True)
    print(f"  LLM model   : {qe.GENERATE_MODEL}", flush=True)
    print(f"  Collection  : {qe.get_collection_id()} ({qe.COLLECTION_NAME})", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    run()
