// Scholar AI — API integration layer
// All requests go through Vite proxy to avoid CORS

/**
 * Send a question to the Scholar AI backend (n8n → query server → Ollama/ChromaDB)
 * @param {string} question
 * @param {AbortSignal} signal
 * @returns {Promise<{success, answer, not_found, sources, latency_ms, model}>}
 */
export async function askQuestion(question, signal) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
    signal,
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Server returned ${res.status}: ${text || res.statusText}`)
  }

  const data = await res.json()
  return data
}

/**
 * Check health of all local services
 * Returns object with keys: query, chromadb, ollama — each true/false
 */
export async function checkHealth() {
  const timeout = (ms) => new AbortController().signal // simple timeout via Promise.race

  const tryFetch = async (url) => {
    try {
      const ctrl = new AbortController()
      const id = setTimeout(() => ctrl.abort(), 4000)
      const res = await fetch(url, { signal: ctrl.signal })
      clearTimeout(id)
      return res.ok
    } catch {
      return false
    }
  }

  const [query, chromadb, ollama] = await Promise.all([
    tryFetch('/api/health/query'),
    tryFetch('/api/health/chromadb'),
    tryFetch('/api/health/ollama'),
  ])

  return { query, chromadb, ollama }
}
